export type AppRole = "admin" | "seller" | "buyer";
export type StoreStatus = "pending" | "active" | "suspended" | "rejected";
export type ProductStatus = "draft" | "active" | "archived";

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

export type Store = {
  id: string;
  owner_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  status: StoreStatus;
  created_at: string;
  updated_at: string;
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
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  price_cents: number;
  stock_quantity: number;
  status: ProductStatus;
  is_featured: boolean;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
  store?: Pick<Store, "id" | "name" | "slug"> | null;
  category?: Pick<Category, "id" | "name" | "slug"> | null;
  liked?: boolean;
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
