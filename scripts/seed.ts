import { config } from "dotenv";
import { createClient, type User } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const abgEmail = process.env.SEED_ABG_EMAIL;
const babaDEmail = process.env.SEED_BABAD_EMAIL;

if (!url) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL is missing.");
}

if (!serviceRoleKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing.");
}

if (!abgEmail) {
  throw new Error("SEED_ABG_EMAIL is missing.");
}

if (!babaDEmail) {
  throw new Error("SEED_BABAD_EMAIL is missing.");
}

const supabase = createClient(url, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

type SellerKey = "abg" | "babad";

type SellerSeed = {
  key: SellerKey;
  email: string;
  fullName: string;
  storeName: string;
  storeSlug: string;
  description: string;
  logoUrl: string;
  bannerUrl: string;
};

type ProductSeed = {
  seller: SellerKey;
  category: "book" | "food";
  name: string;
  slug: string;
  priceCents: number;
  image: string;
  description: string;
  stockQuantity: number;
  isFeatured?: boolean;
};

const sellers: SellerSeed[] = [
  {
    key: "abg",
    email: abgEmail,
    fullName: "ABG",
    storeName: "ABG",
    storeSlug: "abg",
    description: "Koleksi buku Islam terbitan dan pilihan Al Bayan Global.",
    logoUrl: "/images/promos/store-logo.svg",
    bannerUrl: "/images/promos/promo-books.svg",
  },
  {
    key: "babad",
    email: babaDEmail,
    fullName: "BabaD",
    storeName: "BabaD",
    storeSlug: "babad",
    description: "Produk makanan dan sambal pilihan BabaD.",
    logoUrl: "/images/promos/store-logo.svg",
    bannerUrl: "/images/promos/promo-sambal.svg",
  },
];

const products: ProductSeed[] = [
  {
    seller: "babad",
    category: "food",
    name: "Sambal Pedas Manja",
    slug: "sambal-pedas-manja",
    priceCents: 1850,
    image: "/images/products/sambal-pedas-manja.svg",
    description:
      "Sambal seimbang dengan rasa pedas yang mesra dinikmati bersama pelbagai hidangan.",
    stockQuantity: 100,
    isFeatured: true,
  },
  {
    seller: "babad",
    category: "food",
    name: "Sambal Volcano",
    slug: "sambal-volcano",
    priceCents: 1500,
    image: "/images/products/sambal-volcano.svg",
    description:
      "Pilihan sambal lebih pedas untuk peminat rasa yang kuat dan berani.",
    stockQuantity: 100,
    isFeatured: true,
  },
  {
    seller: "abg",
    category: "book",
    name: "Kesucian Jalan Ketaatan",
    slug: "kesucian-jalan-ketaatan",
    priceCents: 1850,
    image: "/images/products/kesucian-jalan-ketaatan.svg",
    description:
      "Buku Kesucian Jalan Ketaatan untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
    isFeatured: true,
  },
  {
    seller: "abg",
    category: "book",
    name: "Terimalah Korban",
    slug: "terimalah-korban",
    priceCents: 1850,
    image: "/images/products/terimalah-korban.svg",
    description:
      "Buku Terimalah Korban untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
    isFeatured: true,
  },
  {
    seller: "abg",
    category: "book",
    name: "Haji Mabrur Impianku",
    slug: "haji-mabrur-impianku",
    priceCents: 1850,
    image: "/images/products/haji-mabrur-impianku.svg",
    description:
      "Buku Haji Mabrur Impianku untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
  {
    seller: "abg",
    category: "book",
    name: "Inspirasi Mualaf",
    slug: "inspirasi-mualaf",
    priceCents: 1850,
    image: "/images/products/inspirasi-mualaf.svg",
    description:
      "Buku Inspirasi Mualaf untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
  {
    seller: "abg",
    category: "book",
    name: "Sempurnakan Ramadanmu",
    slug: "sempurnakan-ramadanmu",
    priceCents: 1850,
    image: "/images/products/sempurnakan-ramadanmu.svg",
    description:
      "Buku Sempurnakan Ramadanmu untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
  {
    seller: "abg",
    category: "book",
    name: "Solat Menuju KeradaanMu",
    slug: "solat-menuju-keradaanmu",
    priceCents: 1850,
    image: "/images/products/solat-menuju-keradaanmu.svg",
    description:
      "Buku Solat Menuju KeradaanMu untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
  {
    seller: "abg",
    category: "book",
    name: "Zakat Kuharap BerkatMu",
    slug: "zakat-kuharap-berkatmu",
    priceCents: 1850,
    image: "/images/products/zakat-kuharap-berkatmu.svg",
    description:
      "Buku Zakat Kuharap BerkatMu untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
];

async function findUserByEmail(email: string): Promise<User | null> {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000,
    });

    if (error) throw error;

    const user = data.users.find(
      (candidate) => candidate.email?.toLowerCase() === email.toLowerCase(),
    );

    if (user) return user;
    if (data.users.length < 1000) break;
  }

  return null;
}

async function seedSeller(seller: SellerSeed) {
  const user = await findUserByEmail(seller.email);

  if (!user) {
    throw new Error(
      `Create or invite ${seller.email} in Supabase Authentication > Users first.`,
    );
  }

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name:
      user.user_metadata.full_name ??
      user.user_metadata.name ??
      seller.fullName,
    role: "seller",
  });

  if (profileError) throw profileError;

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .upsert(
      {
        owner_id: user.id,
        name: seller.storeName,
        slug: seller.storeSlug,
        description: seller.description,
        logo_url: seller.logoUrl,
        banner_url: seller.bannerUrl,
        status: "active",
      },
      { onConflict: "owner_id" },
    )
    .select("id,owner_id,name,slug")
    .single();

  if (storeError) throw storeError;

  return {
    key: seller.key,
    user,
    store,
  };
}

async function main() {
  const sellerResults = await Promise.all(sellers.map(seedSeller));

  const sellerMap = new Map(
    sellerResults.map((result) => [
      result.key,
      {
        userId: result.user.id,
        storeId: result.store.id,
      },
    ]),
  );

  const { data: categories, error: categoryError } = await supabase
    .from("categories")
    .select("id,slug");

  if (categoryError) throw categoryError;

  const categoryMap = new Map(
    categories.map((category) => [category.slug, category.id]),
  );

  const rows = products.map((product) => {
    const seller = sellerMap.get(product.seller);
    const categoryId = categoryMap.get(product.category);

    if (!seller) {
      throw new Error(`Seller configuration missing for ${product.seller}.`);
    }

    if (!categoryId) {
      throw new Error(
        `Category ${product.category} is missing. Run the database migration first.`,
      );
    }

    return {
      store_id: seller.storeId,
      seller_id: seller.userId,
      category_id: categoryId,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price_cents: product.priceCents,
      stock_quantity: product.stockQuantity,
      status: "active",
      is_featured: product.isFeatured ?? false,
      thumbnail_url: product.image,
    };
  });

  const { error: productError } = await supabase
    .from("products")
    .upsert(rows, { onConflict: "slug" });

  if (productError) throw productError;

  console.log("Seed completed successfully.");
  console.log("BabaD: 2 food products");
  console.log("ABG: 7 book products");
  console.log(`Total: ${rows.length} products across 2 stores`);
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
