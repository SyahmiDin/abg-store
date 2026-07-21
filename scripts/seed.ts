import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const sellerEmail = process.env.SEED_SELLER_EMAIL;

if (!url || !secret || !sellerEmail) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and SEED_SELLER_EMAIL before running npm run seed.");
}

const supabase = createClient(url, secret, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function findUserByEmail(email: string) {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const user = data.users.find((candidate) => candidate.email?.toLowerCase() === email.toLowerCase());
    if (user) return user;
    if (data.users.length < 1000) break;
  }
  return null;
}

const products = [
  { category: "food", name: "Sambal Pedas Manja", slug: "sambal-pedas-manja", price_cents: 1850, image: "/images/products/sambal-pedas-manja.svg", description: "Sambal seimbang dengan rasa pedas yang mesra dinikmati bersama pelbagai hidangan." },
  { category: "food", name: "Sambal Volcano", slug: "sambal-volcano", price_cents: 1500, image: "/images/products/sambal-volcano.svg", description: "Pilihan sambal lebih pedas untuk peminat rasa yang kuat dan berani." },
  { category: "book", name: "Kesucian Jalan Ketaatan", slug: "kesucian-jalan-ketaatan", price_cents: 1850, image: "/images/products/kesucian-jalan-ketaatan.svg" },
  { category: "book", name: "Terimalah Korban", slug: "terimalah-korban", price_cents: 1850, image: "/images/products/terimalah-korban.svg" },
  { category: "book", name: "Haji Mabrur Impianku", slug: "haji-mabrur-impianku", price_cents: 1850, image: "/images/products/haji-mabrur-impianku.svg" },
  { category: "book", name: "Inspirasi Mualaf", slug: "inspirasi-mualaf", price_cents: 1850, image: "/images/products/inspirasi-mualaf.svg" },
  { category: "book", name: "Sempurnakan Ramadanmu", slug: "sempurnakan-ramadanmu", price_cents: 1850, image: "/images/products/sempurnakan-ramadanmu.svg" },
  { category: "book", name: "Solat Menuju KeradaanMu", slug: "solat-menuju-keradaanmu", price_cents: 1850, image: "/images/products/solat-menuju-keradaanmu.svg" },
  { category: "book", name: "Zakat Kuharap BerkatMu", slug: "zakat-kuharap-berkatmu", price_cents: 1850, image: "/images/products/zakat-kuharap-berkatmu.svg" },
];

async function main() {
  const user = await findUserByEmail(sellerEmail!);
  if (!user) throw new Error(`Create or invite ${sellerEmail} in Supabase Auth first.`);

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: user.user_metadata.full_name ?? "Penjual Al Bayan",
    role: "seller",
  });
  if (profileError) throw profileError;

  const { data: store, error: storeError } = await supabase.from("stores").upsert({
    owner_id: user.id,
    name: "Kedai Al Bayan",
    slug: "kedai-al-bayan",
    description: "Koleksi buku dan makanan pilihan Al Bayan.",
    logo_url: "/images/promos/store-logo.svg",
    banner_url: "/images/promos/promo-books.svg",
    status: "active",
  }, { onConflict: "owner_id" }).select().single();
  if (storeError) throw storeError;

  const { data: categories, error: categoryError } = await supabase.from("categories").select("id,slug");
  if (categoryError) throw categoryError;
  const categoryMap = new Map(categories.map((category) => [category.slug, category.id]));

  const rows = products.map((product, index) => ({
    store_id: store.id,
    seller_id: user.id,
    category_id: categoryMap.get(product.category),
    name: product.name,
    slug: product.slug,
    description: product.description ?? `Buku ${product.name} untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.`,
    price_cents: product.price_cents,
    stock_quantity: 100,
    status: "active",
    is_featured: index < 4,
    thumbnail_url: product.image,
  }));

  if (rows.some((row) => !row.category_id)) throw new Error("Required categories are missing. Run migrations first.");
  const { error: productError } = await supabase.from("products").upsert(rows, { onConflict: "slug" });
  if (productError) throw productError;

  console.log(`Seeded ${rows.length} products for ${sellerEmail}.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
