# System Architecture

## 1. High-level design

```mermaid
flowchart LR
  U[Web / Mobile Browser] --> E[CDN and Edge Cache]
  E --> N[Next.js 16 App Router]
  N --> SC[Server Components]
  N --> RH[Route Handlers]
  N --> P[proxy.ts Session Refresh]
  SC --> PA[Public Supabase Client]
  RH --> SA[Authenticated Supabase SSR Client]
  P --> A[Supabase Auth]
  PA --> D[(Supabase Postgres)]
  SA --> D
  A --> D
  D --> RLS[Row Level Security]
  D --> F[Postgres Functions / Transactions]
  S[Supabase Storage] -. product assets .-> N
  Q[Payment Provider Adapter] -. future checkout .-> RH
  O[Observability / Error Tracking] -. logs and traces .-> N
```

The web tier is stateless and can scale horizontally. User identity is stored in secure Supabase Auth cookies. Authorization is enforced again in PostgreSQL through RLS, so hiding UI controls is never treated as security.

## 2. Request paths

### Public catalog read

1. Browser requests a page or `GET /api/products`.
2. Next.js uses the publishable Supabase client without a user session.
3. PostgreSQL RLS returns only active stores and active products.
4. API responses include shared-cache headers for CDN reuse.

### Authenticated mutation

1. `proxy.ts` refreshes the Supabase session cookie.
2. Route Handler verifies the authenticated user and current profile role.
3. Zod validates the request payload.
4. Supabase executes the mutation with the user's JWT.
5. PostgreSQL RLS performs the final row-level authorization.

### Atomic cart write

`POST /api/cart/items` calls `add_cart_item()`. The database function locks the product row, checks product availability and stock, then upserts the cart line atomically. This avoids a read-modify-write race in the web server.

## 3. Domain modules

| Module | Responsibility |
|---|---|
| Identity | Email/password, Google OAuth, session refresh, profile creation |
| Authorization | Buyer, seller and admin roles; server checks and RLS |
| Catalog | Categories, stores, products, product images, search and filtering |
| Engagement | Likes and persisted carts |
| Seller | Store application, product CRUD, stock and publication status |
| Admin | Store moderation, role management, audit logs |
| Commerce foundation | Addresses, orders and immutable order-item snapshots |

## 4. Scaling path

The current codebase is suitable as a scalable modular monolith. It avoids premature microservices while keeping clear extraction boundaries.

- Put public pages and catalog API behind a CDN.
- Use Supabase connection pooling for server-side database workloads.
- Add a managed rate limiter at the edge for login and mutation endpoints.
- Move search to PostgreSQL full-text search first; introduce a dedicated search service only when relevance or volume requires it.
- Store media in Supabase Storage or an image CDN, not inside the application repository.
- Add a queue for email, webhook and order-event processing.
- Add read replicas for analytics and heavy catalog reads.
- Partition very large audit/order tables by date when operational data warrants it.
- Preserve the database as the source of truth for inventory and payment state.

## 5. Security model

- Publishable keys are allowed in the browser; secret/service keys remain server-only.
- RLS is enabled for every user-facing table.
- Users cannot update their own `role` column because column privileges exclude it.
- Sellers cannot change store approval status or product ownership columns directly.
- Admin-only changes use guarded `security definer` functions and write audit records.
- Route Handlers are treated as public endpoints and repeat authorization checks.
- Product deletion is a soft archive operation.
- Callback redirects only accept relative paths.
- Security headers are configured in `next.config.ts`.

## 6. UI architecture

```text
RootLayout
├── Header (server: viewer role)
│   ├── Search form
│   ├── Store navigation
│   ├── Likes
│   ├── CartCount (client island)
│   └── Login/Profile action
├── Route content (server by default)
│   ├── HeroCarousel (client island)
│   ├── ProductGrid
│   │   └── ProductCard
│   │       ├── LikeButton (client island)
│   │       └── AddToCartButton (client island)
│   ├── ProfileForm (client island)
│   ├── CartPageClient
│   ├── Seller forms
│   └── Admin moderation controls
└── Footer
```

Server Components handle initial data access and minimize browser JavaScript. Client Components are limited to interactions that require local state, browser APIs or optimistic updates.
