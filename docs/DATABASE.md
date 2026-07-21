# Database Schema

## Core relationships

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : owns
  PROFILES ||--|| CARTS : has
  PROFILES ||--o| STORES : owns
  STORES ||--o{ PRODUCTS : lists
  CATEGORIES ||--o{ PRODUCTS : classifies
  PRODUCTS ||--o{ PRODUCT_IMAGES : has
  PROFILES ||--o{ LIKES : creates
  PRODUCTS ||--o{ LIKES : receives
  CARTS ||--o{ CART_ITEMS : contains
  PRODUCTS ||--o{ CART_ITEMS : referenced_by
  PROFILES ||--o{ ADDRESSES : saves
  PROFILES ||--o{ ORDERS : places
  ORDERS ||--o{ ORDER_ITEMS : snapshots
  PRODUCTS ||--o{ ORDER_ITEMS : source
  STORES ||--o{ ORDER_ITEMS : fulfills
```

## Design decisions

- Monetary values use integer cents to avoid floating-point errors.
- Category is a table, not a fixed enum, so new item types can be added without a schema migration.
- Store status and product status use enums because their state machines are controlled.
- Order items snapshot product name and price so historical orders are not changed when a product is edited.
- One active cart exists per user.
- Composite keys prevent duplicate likes and duplicate product rows within a cart.
- Search and common catalog access paths have dedicated indexes.
- Admin operations write to `audit_logs`.

The complete executable schema, functions, indexes, grants and RLS policies are in `supabase/migrations/0001_initial_schema.sql`.
