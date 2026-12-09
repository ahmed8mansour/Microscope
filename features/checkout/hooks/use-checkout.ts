"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import type { ShippingAddressInput } from "@/features/shipping";

interface ApiErrorBody {
  error?: { code: string; message: string };
}

// Carries the server's error `code` (e.g. "not_verified") alongside the
// message, so callers can branch on a specific failure.
export class ApiError extends Error {
  readonly code: string | null;
  constructor(message: string, code: string | null) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & ApiErrorBody;
  if (!res.ok) {
    throw new ApiError(
      data?.error?.message ?? "Something went wrong. Please try again.",
      data?.error?.code ?? null
    );
  }
  return data;
}

export function useCreateIntent() {
  return useMutation({
    mutationFn: (input: {
      email: string;
      whatsapp: string;
      shippingAddress: ShippingAddressInput;
      quantity: number;
      voucherCode?: string;
      marketingOptIn?: boolean;
    }) =>
      postJson<{ clientSecret: string; orderId: string; paymentIntentId: string }>(
        "/api/checkout/create-intent",
        input
      ),
  });
}

// Fire-and-forget: remembering the address must never disturb checkout.
export function saveCheckoutContact(input: { email: string; quantity: number; marketing?: boolean }) {
  postJson("/api/checkout/lead", input).catch(() => {});
}

export function useVoucher(code: string) {
  return useQuery({
    queryKey: ["voucher", code],
    queryFn: () =>
      postJson<{ code: string; amount: number; targetQuantity: number }>("/api/checkout/voucher", { code }),
    enabled: code !== "",
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
}
