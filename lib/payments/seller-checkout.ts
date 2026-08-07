import {
  createChipPurchase,
  sanitizeChipPurchase,
  type ChipBrandKey,
  type ChipProduct,
} from "@/lib/payments/chip";
import { createAdminSupabase } from "@/lib/supabase/admin";

type ShippingAddress = {
  recipient_name?: string;
  phone?: string;
  line_1?: string;
  line_2?: string | null;
  city?: string;
  state?: string;
  postcode?: string;
  country_code?: string;
};

type OrderItemRow = {
  product_name: string;
  unit_price_cents: number | string;
  quantity: number | string;
  product:
    | { category: { name: string } | { name: string }[] | null }
    | { category: { name: string } | { name: string }[] | null }[]
    | null;
};

const CHIP_BRAND_BY_ORGANIZATION_SLUG: Record<string, ChipBrandKey> = {
  "baba-d-sdn-bhd": "babad",
  "al-bayan-global-sdn-bhd": "abg",
};

export function resolveChipBrandKey(organizationSlug: string): ChipBrandKey {
  const brandKey = CHIP_BRAND_BY_ORGANIZATION_SLUG[organizationSlug];

  if (!brandKey) {
    throw new Error(
      `Tiada CHIP Brand ID ditetapkan untuk organisasi "${organizationSlug}".`,
    );
  }

  return brandKey;
}

export async function ensureChipSellerPurchase(input: {
  sellerOrderId: string;
  buyerId: string;
  buyerEmail: string;
  siteUrl: string;
}) {
  const admin = createAdminSupabase();

  const { data: sellerOrder, error: sellerOrderError } = await admin
    .from("seller_orders")
    .select(
      "id, order_id, organization_id, status, total_cents, payment_status, payment_reference, payment_checkout_url, reservation_expires_at, reservation_released_at",
    )
    .eq("id", input.sellerOrderId)
    .single();

  if (sellerOrderError || !sellerOrder) {
    throw new Error(sellerOrderError?.message || "Seller order tidak ditemui.");
  }

  if (["paid", "processing", "shipped", "completed"].includes(sellerOrder.status)) {
    return {
      sellerOrder,
      checkoutUrl: null,
      alreadyPaid: true,
    };
  }

  if (
    sellerOrder.reservation_released_at ||
    (sellerOrder.reservation_expires_at &&
      new Date(sellerOrder.reservation_expires_at).getTime() < Date.now())
  ) {
    throw new Error("Tempahan stok bagi pembayaran ini telah tamat.");
  }

  if (sellerOrder.payment_checkout_url && sellerOrder.payment_reference) {
    return {
      sellerOrder,
      checkoutUrl: sellerOrder.payment_checkout_url,
      alreadyPaid: false,
    };
  }

  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("id, buyer_id, currency, shipping_address")
    .eq("id", sellerOrder.order_id)
    .eq("buyer_id", input.buyerId)
    .single();

  if (orderError || !order) {
    throw new Error(orderError?.message || "Pesanan tidak ditemui.");
  }

  const { data: organization, error: organizationError } = await admin
    .from("organizations")
    .select("id, slug, legal_name")
    .eq("id", sellerOrder.organization_id)
    .single();

  if (organizationError || !organization) {
    throw new Error(organizationError?.message || "Organisasi tidak ditemui.");
  }

  const { data: itemData, error: itemError } = await admin
    .from("order_items")
    .select(
      "product_name, unit_price_cents, quantity, product:products(category:categories(name))",
    )
    .eq("seller_order_id", sellerOrder.id)
    .order("created_at", { ascending: true });

  if (itemError || !itemData?.length) {
    throw new Error(itemError?.message || "Item seller order tidak ditemui.");
  }

  const address = (order.shipping_address || {}) as ShippingAddress;
  const requiredAddress = {
    fullName: address.recipient_name?.trim(),
    phone: address.phone?.trim(),
    line1: address.line_1?.trim(),
    city: address.city?.trim(),
    state: address.state?.trim(),
    postcode: address.postcode?.trim(),
  };

  if (
    !requiredAddress.fullName ||
    !requiredAddress.phone ||
    !requiredAddress.line1 ||
    !requiredAddress.city ||
    !requiredAddress.state ||
    !requiredAddress.postcode
  ) {
    throw new Error("Maklumat penghantaran pesanan tidak lengkap.");
  }

  const products: ChipProduct[] = (itemData as OrderItemRow[]).map((item) => {
    const product = Array.isArray(item.product) ? item.product[0] : item.product;
    const category = product?.category;
    const categoryValue = Array.isArray(category) ? category[0] : category;

    return {
      name: item.product_name,
      price: Number(item.unit_price_cents),
      quantity: Number(item.quantity),
      category: categoryValue?.name || undefined,
    };
  });

  const brandKey = resolveChipBrandKey(organization.slug);
  const siteUrl = input.siteUrl.replace(/\/$/, "");

  const successUrl =
    `${siteUrl}/payment/success?order_id=${encodeURIComponent(order.id)}` +
    `&seller_order_id=${encodeURIComponent(sellerOrder.id)}`;

  const failureUrl =
    `${siteUrl}/payment/failed?order_id=${encodeURIComponent(order.id)}` +
    `&seller_order_id=${encodeURIComponent(sellerOrder.id)}`;

  const purchase = await createChipPurchase({
    brandKey,
    orderId: sellerOrder.id,
    email: input.buyerEmail,
    fullName: requiredAddress.fullName,
    phone: requiredAddress.phone,
    address: {
      line1: requiredAddress.line1,
      line2: address.line_2 || undefined,
      city: requiredAddress.city,
      state: requiredAddress.state,
      postcode: requiredAddress.postcode,
      countryCode: address.country_code || "MY",
    },
    products,
    successUrl,
    failureUrl,
    callbackUrl: `${siteUrl}/api/payments/chip/callback`,
  });

  if (!purchase.checkout_url) {
    throw new Error("CHIP tidak memulangkan checkout_url.");
  }

  const { data: attachedData, error: attachedError } = await admin.rpc(
    "attach_chip_seller_purchase",
    {
      p_seller_order_id: sellerOrder.id,
      p_buyer_id: input.buyerId,
      p_purchase_id: purchase.id,
      p_checkout_url: purchase.checkout_url,
      p_is_test: purchase.is_test,
      p_payment_payload: {
        ...sanitizeChipPurchase(purchase),
        chip_brand_key: brandKey,
        organization_id: organization.id,
        organization_slug: organization.slug,
        organization_name: organization.legal_name,
        parent_order_id: order.id,
      },
    },
  );

  if (attachedError) {
    throw new Error(attachedError.message);
  }

  const attached = Array.isArray(attachedData) ? attachedData[0] : attachedData;

  return {
    sellerOrder: attached || sellerOrder,
    checkoutUrl: purchase.checkout_url,
    alreadyPaid: false,
    brandKey,
    organization,
  };
}
