export type AppRole = "admin" | "seller" | "buyer";
export type StoreStatus = "pending" | "active" | "suspended" | "rejected";
export type ProductStatus = "draft" | "active" | "archived";
export type OrganizationMemberRole = "owner" | "admin" | "manager" | "staff";
export type OrganizationStatus = "active" | "suspended";
export type BrandStatus = "active" | "inactive";
export type OrderStatus = "pending" | "paid" | "processing" | "shipped" | "completed" | "cancelled" | "refunded";

export type Profile = {
  id: string;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  phone: string | null;
  bio: string | null;
  role: AppRole;
  created_at: string;
  updated_at: string;
};

export type Organization = {
  id: string;
  legal_name: string;
  registration_number: string | null;
  slug: string;
  email: string | null;
  phone: string | null;
  logo_url: string | null;
  status: OrganizationStatus;
  created_at: string;
  updated_at: string;
};

export type OrganizationMember = {
  organization_id: string;
  user_id: string;
  role: OrganizationMemberRole;
  created_at: string;
  updated_at: string;
  organization?: Organization | null;
};

export type Brand = {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  status: BrandStatus;
  created_at: string;
  updated_at: string;
  organization?: Pick<Organization, "id" | "legal_name" | "slug"> | null;
};

export type Store = {
  id: string;
  owner_id: string | null;
  organization_id: string;
  brand_id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  status: StoreStatus;
  created_at: string;
  updated_at: string;
  organization?: Pick<Organization, "id" | "legal_name" | "slug"> | null;
  brand?: Pick<Brand, "id" | "name" | "slug"> | null;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type Product = {
  id: string;
  store_id: string;
  seller_id: string | null;
  organization_id: string;
  brand_id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  price_cents: number;
  stock_quantity: number;
  reserved_quantity?: number;
  status: ProductStatus;
  is_featured: boolean;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
  store?: Pick<Store, "id" | "name" | "slug"> | null;
  brand?: Pick<Brand, "id" | "name" | "slug"> | null;
  organization?: Pick<Organization, "id" | "legal_name" | "slug"> | null;
  category?: Pick<Category, "id" | "name" | "slug"> | null;
  liked?: boolean;
};

export type SellerOrder = {
  id: string;
  order_id: string;
  organization_id: string;
  status: OrderStatus;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  created_at: string;
  updated_at: string;
  organization?: Pick<Organization, "id" | "legal_name" | "slug"> | null;
};

export type CartLine = {
  product_id: string;
  quantity: number;
  product: Product;
};

export type Viewer = {
  id: string;
  email: string | null;
  profile: Profile | null;
};
