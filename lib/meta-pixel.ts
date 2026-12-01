const rawPixelId = (
  process.env.NEXT_PUBLIC_META_PIXEL_ID || "1143312478493401"
).trim();

export const META_PIXEL_ID = /^\d{5,25}$/.test(rawPixelId) ? rawPixelId : "";

export const COOKIE_CONSENT_KEY = "batata_top_cookie_consent_v1";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

/** Opt-in: sem escolha salva (ou SSR) = NEGADO. Só `marketing: true` libera. */
export function hasMarketingConsent(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const stored = window.localStorage.getItem(COOKIE_CONSENT_KEY) || "";
    if (!stored) {
      return false;
    }
    const parsed = JSON.parse(stored) as { marketing?: unknown } | null;
    return parsed?.marketing === true;
  } catch {
    return false;
  }
}

export function fbqTrack(
  event: string,
  params?: Record<string, unknown>,
  options?: { eventID?: string }
): void {
  if (
    typeof window === "undefined" ||
    typeof window.fbq !== "function" ||
    !hasMarketingConsent()
  ) {
    return;
  }

  if (options) {
    window.fbq("track", event, params ?? {}, options);
  } else if (params) {
    window.fbq("track", event, params);
  } else {
    window.fbq("track", event);
  }
}

export function trackPageView(): void {
  fbqTrack("PageView");
}

export function trackViewContent(params: {
  id: string;
  name: string;
  category?: string;
  value: number;
}): void {
  fbqTrack("ViewContent", {
    content_ids: [params.id],
    content_name: params.name,
    content_category: params.category,
    content_type: "product",
    value: Number(params.value) || 0,
    currency: "BRL",
  });
}

export function trackAddToCart(params: {
  id: string;
  name: string;
  category?: string;
  value: number;
  quantity?: number;
}): void {
  fbqTrack("AddToCart", {
    content_ids: [params.id],
    content_name: params.name,
    content_category: params.category,
    content_type: "product",
    value: Number(params.value) || 0,
    num_items: params.quantity ?? 1,
    currency: "BRL",
  });
}

export function trackInitiateCheckout(params: {
  contentIds: string[];
  numItems: number;
  value: number;
}): void {
  fbqTrack("InitiateCheckout", {
    content_ids: params.contentIds,
    content_type: "product",
    num_items: params.numItems,
    value: Number(params.value) || 0,
    currency: "BRL",
  });
}

export function trackPurchase(params: {
  orderId: string;
  value: number;
  contentIds: string[];
  numItems: number;
}): void {
  if (
    typeof window === "undefined" ||
    typeof window.fbq !== "function" ||
    !hasMarketingConsent()
  ) {
    return;
  }

  const storageKey = `meta_pixel_purchase_${params.orderId}`;
  try {
    if (window.sessionStorage.getItem(storageKey)) {
      return;
    }
    window.sessionStorage.setItem(storageKey, "1");
  } catch {
    // Ignore sessionStorage errors (e.g. private browsing restrictions)
  }

  fbqTrack(
    "Purchase",
    {
      content_ids: params.contentIds,
      content_type: "product",
      num_items: params.numItems,
      value: Number(params.value) || 0,
      currency: "BRL",
      order_id: params.orderId,
    },
    { eventID: params.orderId }
  );
}
