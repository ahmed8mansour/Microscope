"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { MAX_REFUND_PHOTOS } from "@/lib/email/refund-request";

const MAX_PHOTOS = MAX_REFUND_PHOTOS;

// Shrinks a photo so three of them fit within the hosting upload limit.
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("shrink failed"))), "image/jpeg", 0.8),
  );
}

export default function RefundRequestForm() {
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  function onPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError(photos.length + files.length > MAX_PHOTOS ? `You can add up to ${MAX_PHOTOS} photos.` : "");
    const added = files.slice(0, MAX_PHOTOS - photos.length);
    setPhotos([...photos, ...added.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  }

  function removePhoto(url: string) {
    URL.revokeObjectURL(url);
    setPhotos(photos.filter((p) => p.url !== url));
    setError("");
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    if (!photos.length) return setError("Please add at least one photo.");
    setError("");
    setStatus("sending");
    try {
      for (const [i, p] of photos.entries()) body.append("photos", await shrink(p.file), `photo-${i + 1}.jpg`);
      const res = await fetch("/api/refund-request", { method: "POST", body });
      if (res.ok) return setStatus("sent");
      if (res.status === 429) {
        setStatus("idle");
        return setError("Too many tries. Please wait a few minutes and send again.");
      }
      throw new Error("send failed");
    } catch {
      setStatus("idle");
      setError("We could not send your request. Please try again, or message us on WhatsApp.");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="legal-prose">
        <h2>Request received</h2>
        <p>
          We will review it and reply by email within 2 business days. If it is
          approved, the money goes back to your original payment method. If not,
          we will tell you why.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <div>
        <label htmlFor="orderId" className="co-label !text-ink">Order number</label>
        <input id="orderId" name="orderId" required maxLength={60} className="co-field" />
        <p className="text-caption text-ink/50 mt-1">It is in your order confirmation email.</p>
      </div>
      <div>
        <label htmlFor="email" className="co-label !text-ink">Email used for the order</label>
        <input id="email" name="email" type="email" autoComplete="email" required maxLength={120} className="co-field" />
      </div>
      <div>
        <label htmlFor="problem" className="co-label !text-ink">What is wrong?</label>
        <select id="problem" name="problem" required defaultValue="" className="co-field">
          <option value="" disabled>Choose one</option>
          <option>Faulty</option>
          <option>Damaged</option>
          <option>Not as described</option>
        </select>
      </div>
      <div>
        <label htmlFor="details" className="co-label !text-ink">Tell us what happened</label>
        <textarea id="details" name="details" required rows={4} maxLength={600} className="co-field !h-auto !py-3" />
      </div>
      <div>
        <label htmlFor="photos" className="co-label !text-ink">Photos (1 to {MAX_PHOTOS})</label>
        <input id="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onPhotos} disabled={photos.length >= MAX_PHOTOS} className="block w-full text-ink" />
        {photos.length > 0 && (
          <ul className="mt-3 flex gap-3">
            {photos.map((p) => (
              <li key={p.url} className="text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen file */}
                <img src={p.url} alt={p.file.name} className="h-24 w-24 rounded-xl object-cover" />
                <button type="button" onClick={() => removePhoto(p.url)} className="co-link text-sm cursor-pointer">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && <p role="alert" className="text-ink font-semibold">{error}</p>}
      <button type="submit" disabled={status === "sending"} className="co-btn font-body">
        {status === "sending" ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
