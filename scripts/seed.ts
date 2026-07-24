import { config } from "dotenv";
import { createClient, type User } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const abgEmail = process.env.SEED_ABG_EMAIL;
const babaDEmail = process.env.SEED_BABAD_EMAIL;

if (!url || !serviceRoleKey || !abgEmail || !babaDEmail) {
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_ABG_EMAIL and SEED_BABAD_EMAIL before running npm run seed.",
  );
}

const supabase = createClient(url, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

type WorkspaceKey = "abg" | "babad";

type WorkspaceSeed = {
  key: WorkspaceKey;
  email: string;
  fullName: string;
  organizationLegalName: string;
  organizationSlug: string;
  brandName: string;
  brandSlug: string;
  storeName: string;
  storeSlug: string;
  description: string;
  logoUrl: string;
  bannerUrl: string;
};

type ProductSeed = {
  workspace: WorkspaceKey;
  category: "book" | "food";
  name: string;
  slug: string;
  priceCents: number;
  image: string;
  description: string;
  stockQuantity: number;
  isFeatured?: boolean;
};

const workspaces: WorkspaceSeed[] = [
  {
    key: "babad",
    email: babaDEmail,
    fullName: "Baba D",
    organizationLegalName: "Baba D Sdn. Bhd.",
    organizationSlug: "baba-d-sdn-bhd",
    brandName: "Baba D",
    brandSlug: "baba-d",
    storeName: "Baba D Official Store",
    storeSlug: "babad",
    description: "Produk makanan dan sambal pilihan Baba D.",
    logoUrl: "/images/promos/store-logo.svg",
    bannerUrl: "/images/promos/promo-sambal.svg",
  },
  {
    key: "abg",
    email: abgEmail,
    fullName: "Al Bayan Global",
    organizationLegalName: "Al Bayan Global Sdn. Bhd.",
    organizationSlug: "al-bayan-global-sdn-bhd",
    brandName: "Al Bayan Global",
    brandSlug: "al-bayan-global",
    storeName: "Al Bayan Global Official Store",
    storeSlug: "abg",
    description: "Koleksi buku Islam terbitan dan pilihan Al Bayan Global.",
    logoUrl: "/images/promos/store-logo.svg",
    bannerUrl: "/images/promos/promo-books.svg",
  },
];

const products: ProductSeed[] = [
  {
    workspace: "babad",
    category: "food",
    name: "Sambal Pedas Manja",
    slug: "sambal-pedas-manja",
    priceCents: 1850,
    image: "/images/products/sambal-pedas-manja.svg",
    description: "Sambal seimbang dengan rasa pedas yang mesra dinikmati bersama pelbagai hidangan.",
    stockQuantity: 100,
    isFeatured: true,
  },
  {
    workspace: "babad",
    category: "food",
    name: "Sambal Volcano",
    slug: "sambal-volcano",
    priceCents: 1500,
    image: "/images/products/sambal-volcano.svg",
    description: "Pilihan sambal lebih pedas untuk peminat rasa yang kuat dan berani.",
    stockQuantity: 100,
    isFeatured: true,
  },
  {
    workspace: "abg",
    category: "book",
    name: "Kesucian Jalan Ketaatan",
    slug: "kesucian-jalan-ketaatan",
    priceCents: 1850,
    image: "/images/products/kesucian-jalan-ketaatan.svg",
    description: "Buku Kesucian Jalan Ketaatan untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
    isFeatured: true,
  },
  {
    workspace: "abg",
    category: "book",
    name: "Terimalah Korban",
    slug: "terimalah-korban",
    priceCents: 1850,
    image: "/images/products/terimalah-korban.svg",
    description: "Buku Terimalah Korban untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
    isFeatured: true,
  },
  {
    workspace: "abg",
    category: "book",
    name: "Haji Mabrur Impianku",
    slug: "haji-mabrur-impianku",
    priceCents: 1850,
    image: "/images/products/haji-mabrur-impianku.svg",
    description: "Buku Haji Mabrur Impianku untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
  {
    workspace: "abg",
    category: "book",
    name: "Inspirasi Mualaf",
    slug: "inspirasi-mualaf",
    priceCents: 1850,
    image: "/images/products/inspirasi-mualaf.svg",
    description: "Buku Inspirasi Mualaf untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
  {
    workspace: "abg",
    category: "book",
    name: "Sempurnakan Ramadanmu",
    slug: "sempurnakan-ramadanmu",
    priceCents: 1850,
    image: "/images/products/sempurnakan-ramadanmu.svg",
    description: "Buku Sempurnakan Ramadanmu untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
  {
    workspace: "abg",
    category: "book",
    name: "Solat Menuju KeradaanMu",
    slug: "solat-menuju-keradaanmu",
    priceCents: 1850,
    image: "/images/products/solat-menuju-keradaanmu.svg",
    description: "Buku Solat Menuju KeradaanMu untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
  {
    workspace: "abg",
    category: "book",
    name: "Zakat Kuharap BerkatMu",
    slug: "zakat-kuharap-berkatmu",
    priceCents: 1850,
    image: "/images/products/zakat-kuharap-berkatmu.svg",
    description: "Buku Zakat Kuharap BerkatMu untuk bacaan, pembelajaran dan pengukuhan kefahaman Islam.",
    stockQuantity: 100,
  },
];

async function findUserByEmail(email: string): Promise<User | null> {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;

    const user = data.users.find((candidate) => candidate.email?.toLowerCase() === email.toLowerCase());
    if (user) return user;
    if (data.users.length < 1000) break;
  }

  return null;
}

async function seedWorkspace(workspace: WorkspaceSeed) {
  const user = await findUserByEmail(workspace.email);
  if (!user) {
    throw new Error(`Create or invite ${workspace.email} in Supabase Authentication > Users first.`);
  }

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: user.user_metadata.full_name ?? user.user_metadata.name ?? workspace.fullName,
    role: "seller",
  });
  if (profileError) throw profileError;

  const { data: organization, error: organizationError } = await supabase
    .from("organizations")
    .upsert(
      {
        legal_name: workspace.organizationLegalName,
        slug: workspace.organizationSlug,
        logo_url: workspace.logoUrl,
        status: "active",
      },
      { onConflict: "slug" },
    )
    .select("id,legal_name,slug")
    .single();
  if (organizationError) throw organizationError;

  const { error: membershipError } = await supabase
    .from("organization_members")
    .upsert(
      {
        organization_id: organization.id,
        user_id: user.id,
        role: "owner",
      },
      { onConflict: "organization_id,user_id" },
    );
  if (membershipError) throw membershipError;

  const { data: brand, error: brandError } = await supabase
    .from("brands")
    .upsert(
      {
        organization_id: organization.id,
        name: workspace.brandName,
        slug: workspace.brandSlug,
        description: workspace.description,
        logo_url: workspace.logoUrl,
        banner_url: workspace.bannerUrl,
        status: "active",
      },
      { onConflict: "slug" },
    )
    .select("id,name,slug")
    .single();
  if (brandError) throw brandError;

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .upsert(
      {
        owner_id: user.id,
        organization_id: organization.id,
        brand_id: brand.id,
        name: workspace.storeName,
        slug: workspace.storeSlug,
        description: workspace.description,
        logo_url: workspace.logoUrl,
        banner_url: workspace.bannerUrl,
        status: "active",
      },
      { onConflict: "slug" },
    )
    .select("id,organization_id,brand_id,name,slug")
    .single();
  if (storeError) throw storeError;

  return { key: workspace.key, user, organization, brand, store };
}

async function main() {
  const workspaceResults = await Promise.all(workspaces.map(seedWorkspace));
  const workspaceMap = new Map(
    workspaceResults.map((result) => [
      result.key,
      {
        userId: result.user.id,
        organizationId: result.organization.id,
        brandId: result.brand.id,
        storeId: result.store.id,
      },
    ]),
  );

  const { data: categories, error: categoryError } = await supabase.from("categories").select("id,slug");
  if (categoryError) throw categoryError;
  const categoryMap = new Map(categories.map((category) => [category.slug, category.id]));

  const rows = products.map((product) => {
    const workspace = workspaceMap.get(product.workspace);
    const categoryId = categoryMap.get(product.category);
    if (!workspace) throw new Error(`Workspace configuration missing for ${product.workspace}.`);
    if (!categoryId) throw new Error(`Category ${product.category} is missing. Run all migrations first.`);

    return {
      store_id: workspace.storeId,
      seller_id: workspace.userId,
      organization_id: workspace.organizationId,
      brand_id: workspace.brandId,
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

  const { error: productError } = await supabase.from("products").upsert(rows, { onConflict: "slug" });
  if (productError) throw productError;

  console.log("Multi-brand seed completed successfully.");
  console.log("Baba D Sdn. Bhd. → Baba D → 2 food products");
  console.log("Al Bayan Global Sdn. Bhd. → Al Bayan Global → 7 book products");
  console.log(`Total: ${rows.length} products across 2 organizations and 2 brands`);
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
