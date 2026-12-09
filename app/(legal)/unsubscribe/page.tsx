import type { Metadata } from "next";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; done?: string }>;
}) {
  const { id, done } = await searchParams;
  return (
    <>
      <h1 className="font-display text-4xl text-ink mb-4">
        {done ? "You are unsubscribed" : "Unsubscribe"}
      </h1>
      <div className="legal-prose">
        {done ? (
          <p>We will not send you any more reminders or offers. Emails about an order you placed still arrive.</p>
        ) : id ? (
          <form method="post" action={`/api/unsubscribe?id=${encodeURIComponent(id)}`}>
            <p>Stop reminders and offers to this email address?</p>
            <button type="submit" className="co-btn font-body max-w-xs">
              Unsubscribe me
            </button>
          </form>
        ) : (
          <p>Use the unsubscribe link at the bottom of our email.</p>
        )}
      </div>
    </>
  );
}
