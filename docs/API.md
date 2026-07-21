# API Endpoints

All payloads are JSON. Authenticated requests use the Supabase session cookie.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Application and database health |
| GET | `/api/products` | Public | Paginated active catalog; supports `q`, `category`, `store`, `limit`, `offset` |
| POST | `/api/products` | Seller/Admin | Create a product |
| GET | `/api/products/:id` | Public/Owner | Read a visible product |
| PATCH | `/api/products/:id` | Seller/Admin | Update an owned product |
| DELETE | `/api/products/:id` | Seller/Admin | Soft archive a product |
| GET | `/api/stores` | Public | List active stores |
| POST | `/api/stores` | Authenticated | Submit a pending store application |
| GET | `/api/stores/:slug` | Public/Owner | Read a visible store |
| PATCH | `/api/stores/:slug` | Owner/Admin | Update store presentation fields |
| GET | `/api/profile` | Authenticated | Read own profile |
| PUT | `/api/profile` | Authenticated | Update own editable profile fields |
| GET | `/api/cart` | Buyer | Read persisted cart |
| POST | `/api/cart/items` | Buyer | Atomically add or increment a cart item |
| PATCH | `/api/cart/items/:productId` | Buyer | Set quantity |
| DELETE | `/api/cart/items/:productId` | Buyer | Remove cart item |
| POST | `/api/likes/:productId` | Buyer | Add to liked products |
| DELETE | `/api/likes/:productId` | Buyer | Remove from liked products |
| PATCH | `/api/admin/stores/:id` | Admin | Approve, reject or suspend a store |
| PATCH | `/api/admin/users/:id/role` | Admin | Change a user's application role |
| POST | `/api/auth/signout` | Authenticated | Revoke the current session and clear cookies |

## Error shape

```json
{
  "error": "Human-readable message",
  "details": {}
}
```

Typical status codes are `400`, `401`, `403`, `404`, `422`, `500` and `503`.
