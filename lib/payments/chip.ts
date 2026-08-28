const DEFAULT_CHIP_API_URL =
  "https://gate.chip-in.asia/api/v1";

export type ChipBrandKey =
  | "babad"
  | "abg";

type ChipAccountConfig = {
  apiKey: string;
  brandId: string;
  displayName: string;
  referencePrefix: string;
};

export type ChipProduct = {
  name: string;
  price: number;
  quantity: number;
  category?: string;
};

export type ChipPurchaseStatus =
  | "created"
  | "sent"
  | "viewed"
  | "error"
  | "cancelled"
  | "overdue"
  | "expired"
  | "blocked"
  | "hold"
  | "released"
  | "pending_release"
  | "pending_capture"
  | "preauthorized"
  | "paid"
  | "pending_execute"
  | "pending_charge"
  | "cleared"
  | "settled"
  | "chargeback"
  | "pending_refund"
  | "refunded";

export type ChipPurchase = {
  id: string;
  status: ChipPurchaseStatus;
  checkout_url: string | null;
  order_id: string | null;
  is_test: boolean;

  payment: {
    amount: number;
    currency: string;
    paid_on?: number | null;
  } | null;

  purchase: {
    total: number;
    currency: string;
    metadata?: Record<string, unknown>;
  };

  transaction_data?: {
    payment_method?: string | null;
  } | null;
};

export type CreatePurchaseInput = {
  brandKey: ChipBrandKey;

  orderId: string;
  email: string;
  fullName: string;
  phone: string;

  address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postcode: string;
    countryCode: string;
  };

  products: ChipProduct[];

  successUrl: string;
  failureUrl: string;
  callbackUrl?: string;
};

class ChipApiError extends Error {
  status: number;

  constructor(
    status: number,
    message: string,
  ) {
    super(message);

    this.name = "ChipApiError";
    this.status = status;
  }
}

function getChipApiUrl() {
  return (
    process.env.CHIP_API_URL ||
    DEFAULT_CHIP_API_URL
  ).replace(/\/$/, "");
}

export function getMixedCheckoutBrand():
  ChipBrandKey {
  const value =
    process.env
      .CHIP_MIXED_CHECKOUT_ACCOUNT;

  if (
    value !== "abg" &&
    value !== "babad"
  ) {
    throw new Error(
      "CHIP_MIXED_CHECKOUT_ACCOUNT mesti ditetapkan kepada 'abg' atau 'babad'.",
    );
  }

  return value;
}

function getChipAccountConfig(
  brandKey: ChipBrandKey,
): ChipAccountConfig {
  const mode =
    process.env.CHIP_MODE || "test";

  if (mode !== "test") {
    throw new Error(
      "Integrasi CHIP kini dikunci kepada test mode.",
    );
  }

  if (brandKey === "babad") {
    const apiKey =
      process.env
        .CHIP_BABAD_TEST_API_KEY;

    const brandId =
      process.env
        .CHIP_BABAD_BRAND_ID;

    if (!apiKey) {
      throw new Error(
        "CHIP_BABAD_TEST_API_KEY belum ditetapkan.",
      );
    }

    if (!brandId) {
      throw new Error(
        "CHIP_BABAD_BRAND_ID belum ditetapkan.",
      );
    }

    return {
      apiKey,
      brandId,
      displayName:
        "Baba D Sdn. Bhd.",
      referencePrefix:
        "BABAD",
    };
  }

  const apiKey =
    process.env
      .CHIP_ABG_TEST_API_KEY;

  const brandId =
    process.env
      .CHIP_ABG_BRAND_ID;

  if (!apiKey) {
    throw new Error(
      "CHIP_ABG_TEST_API_KEY belum ditetapkan.",
    );
  }

  if (!brandId) {
    throw new Error(
      "CHIP_ABG_BRAND_ID belum ditetapkan.",
    );
  }

  return {
    apiKey,
    brandId,
    displayName:
      "Al Bayan Global Sdn. Bhd.",
    referencePrefix:
      "ABG",
  };
}

function isPrivateIpv4(
  hostname: string,
): boolean {
  const parts =
    hostname
      .split(".")
      .map(Number);

  if (
    parts.length !== 4 ||
    parts.some(
      (part) =>
        !Number.isInteger(part) ||
        part < 0 ||
        part > 255,
    )
  ) {
    return false;
  }

  const [first, second] =
    parts;

  return (
    first === 10 ||
    first === 127 ||
    (
      first === 169 &&
      second === 254
    ) ||
    (
      first === 172 &&
      second >= 16 &&
      second <= 31
    ) ||
    (
      first === 192 &&
      second === 168
    )
  );
}

function isLocalOrPrivateHostname(
  hostname: string,
): boolean {
  const normalized =
    hostname
      .toLowerCase()
      .replace(/^\[/, "")
      .replace(/\]$/, "");

  return (
    normalized ===
      "localhost" ||
    normalized === "::1" ||
    normalized.endsWith(
      ".localhost",
    ) ||
    normalized.endsWith(
      ".local",
    ) ||
    isPrivateIpv4(
      normalized,
    )
  );
}

function getValidChipCallbackUrl(
  callbackUrl?: string,
): string | undefined {
  if (!callbackUrl?.trim()) {
    return undefined;
  }

  try {
    const url =
      new URL(callbackUrl);

    if (
      url.protocol !==
        "http:" &&
      url.protocol !==
        "https:"
    ) {
      return undefined;
    }

    if (
      isLocalOrPrivateHostname(
        url.hostname,
      )
    ) {
      return undefined;
    }

    const unsupportedPort =
      url.port !== "" &&
      !(
        url.protocol ===
          "http:" &&
        url.port === "80"
      ) &&
      !(
        url.protocol ===
          "https:" &&
        url.port === "443"
      );

    if (unsupportedPort) {
      return undefined;
    }

    return url.toString();
  } catch {
    return undefined;
  }
}

async function chipRequest<T>(
  brandKey: ChipBrandKey,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const account =
    getChipAccountConfig(
      brandKey,
    );

  const apiUrl =
    getChipApiUrl();

  const headers =
    new Headers(
      init.headers,
    );

  headers.set(
    "Authorization",
    `Bearer ${account.apiKey}`,
  );

  headers.set(
    "Content-Type",
    "application/json",
  );

  headers.set(
    "Accept",
    "application/json",
  );

  const response =
    await fetch(
      `${apiUrl}${path}`,
      {
        ...init,
        headers,
        cache: "no-store",
        signal:
          AbortSignal.timeout(
            20_000,
          ),
      },
    );

  const raw =
    await response.text();

  let payload:
    unknown = null;

  try {
    payload =
      raw
        ? JSON.parse(raw)
        : null;
  } catch {
    payload = raw;
  }

  if (!response.ok) {
    let message =
      "Permintaan CHIP gagal.";

    if (
      typeof payload ===
        "string" &&
      payload.trim()
    ) {
      message = payload;
    } else if (
      payload &&
      typeof payload ===
        "object"
    ) {
      const record =
        payload as Record<
          string,
          unknown
        >;

      if (
        "__all__" in record
      ) {
        message =
          JSON.stringify(
            record.__all__,
          );
      } else if (
        "detail" in record
      ) {
        message =
          String(
            record.detail,
          );
      } else if (
        "message" in record
      ) {
        message =
          String(
            record.message,
          );
      } else {
        message =
          JSON.stringify(
            record,
          );
      }
    }

    throw new ChipApiError(
      response.status,
      `CHIP API ${response.status}: ${message}`,
    );
  }

  return payload as T;
}

export async function createChipPurchase(
  input: CreatePurchaseInput,
): Promise<ChipPurchase> {
  const account =
    getChipAccountConfig(
      input.brandKey,
    );

  if (
    !input.products.length
  ) {
    throw new Error(
      "Tiada produk untuk pembayaran CHIP.",
    );
  }

  const invalidProduct =
    input.products.find(
      (product) =>
        !product.name.trim() ||
        !Number.isInteger(
          product.price,
        ) ||
        product.price <= 0 ||
        !Number.isInteger(
          product.quantity,
        ) ||
        product.quantity <= 0,
    );

  if (invalidProduct) {
    throw new Error(
      "Maklumat produk CHIP tidak sah.",
    );
  }

  const streetAddress = [
    input.address.line1,
    input.address.line2,
  ]
    .filter(Boolean)
    .join(", ");

  const orderReference =
    `${
      account.referencePrefix
    }-${input.orderId}`
      .slice(0, 128);

  const successCallback =
    getValidChipCallbackUrl(
      input.callbackUrl,
    );

  const requestPayload:
    Record<
      string,
      unknown
    > = {
    client: {
      email:
        input.email,

      full_name:
        input.fullName,

      phone:
        input.phone,

      shipping_street_address:
        streetAddress,

      shipping_city:
        input.address.city,

      shipping_state:
        input.address.state,

      shipping_zip_code:
        input.address.postcode,

      shipping_country:
        input.address.countryCode,
    },

    purchase: {
      currency: "MYR",

      products:
        input.products,

      notes:
        `Pesanan ${
          account.displayName
        } ${input.orderId}`,

      metadata: {
        order_id:
          input.orderId,

        chip_account:
          input.brandKey,

        company_name:
          account.displayName,
      },

      due_strict: true,
    },

    brand_id:
      account.brandId,

    order_id:
      input.orderId,

    reference:
      orderReference,

    due:
      Math.floor(
        Date.now() /
          1000,
      ) +
      45 * 60,

    success_redirect:
      input.successUrl,

    failure_redirect:
      input.failureUrl,

    cancel_redirect:
      input.failureUrl,

    send_receipt: true,

    platform: "web",

    creator_agent:
      "abg-commerce/1.0",
  };

  if (successCallback) {
    requestPayload
      .success_callback =
      successCallback;
  }

  return chipRequest<
    ChipPurchase
  >(
    input.brandKey,
    "/purchases/",
    {
      method: "POST",

      body:
        JSON.stringify(
          requestPayload,
        ),
    },
  );
}

/**
 * If the account is known, pass brandKey.
 *
 * If omitted, the function attempts to locate the
 * purchase in both CHIP accounts. This preserves
 * compatibility with the existing success-page code.
 */
export async function retrieveChipPurchase(
  purchaseId: string,
  brandKey?: ChipBrandKey,
): Promise<ChipPurchase> {
  if (
    !purchaseId.trim()
  ) {
    throw new Error(
      "Purchase ID CHIP tidak sah.",
    );
  }

  const path =
    `/purchases/${
      encodeURIComponent(
        purchaseId,
      )
    }/`;

  if (brandKey) {
    return chipRequest<
      ChipPurchase
    >(
      brandKey,
      path,
      {
        method: "GET",
      },
    );
  }

  const accounts:
    ChipBrandKey[] = [
      "abg",
      "babad",
    ];

  let lastError:
    unknown = null;

  for (
    const account of accounts
  ) {
    try {
      return await chipRequest<
        ChipPurchase
      >(
        account,
        path,
        {
          method: "GET",
        },
      );
    } catch (error) {
      lastError = error;

      /*
       * Purchase belonging to another account
       * may be unavailable through this key.
       */
      if (
        error instanceof
          ChipApiError &&
        ![
          401,
          403,
          404,
        ].includes(
          error.status,
        )
      ) {
        throw error;
      }
    }
  }

  throw (
    lastError ??
    new Error(
      "Purchase CHIP tidak ditemui.",
    )
  );
}

export function isChipPaid(
  status:
    ChipPurchaseStatus,
): boolean {
  return (
    status === "paid" ||
    status === "cleared" ||
    status === "settled"
  );
}

export function isChipTerminalFailure(
  status:
    ChipPurchaseStatus,
): boolean {
  return (
    status ===
      "cancelled" ||
    status ===
      "expired" ||
    status ===
      "blocked" ||
    status ===
      "overdue" ||
    status ===
      "error"
  );
}

export function sanitizeChipPurchase(
  purchase:
    ChipPurchase,
) {
  return {
    id:
      purchase.id,

    status:
      purchase.status,

    is_test:
      purchase.is_test,

    order_id:
      purchase.order_id,

    amount:
      purchase.payment
        ?.amount ??
      purchase.purchase
        .total,

    currency:
      purchase.payment
        ?.currency ??
      purchase.purchase
        .currency,

    payment_method:
      purchase
        .transaction_data
        ?.payment_method ??
      null,
  };
}