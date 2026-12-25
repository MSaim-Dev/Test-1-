# Security Specification — Alder & Still Firestore Rules

## 1. Data Invariants

1. **Collections (`/collections/{collectionId}`)**: Readable publicly by storefront shoppers. Only verified administrators (`isAdmin()`) may create, update, or delete collections. All IDs match `^[a-zA-Z0-9_\-]+$` (≤ 128 chars) and all slugs match `^[a-z0-9-]+$`.
2. **Products (`/products/{productId}`)**: Readable publicly by storefront shoppers. Only verified administrators may create, update, or delete products. On create, `collectionId` must reference an existing document in `/collections/{collectionId}`. Variants list is bounded between 1 and 12 entries.
3. **Orders (`/orders/{orderId}`)**: Guests may submit a new order (`create`) only if the document ID equals `data.id`, `stage` starts strictly at `0` (`Order Confirmed`), and `items` contains 1–50 items. Single-document `get` by exact valid Order ID enables guest order tracking; full collection `list`, `update`, and `delete` are restricted strictly to `isAdmin()` so customer PII (email, street address) cannot be scraped or modified by visitors.
4. **Admin Users (`/adminUsers/{uid}`)**: Only the matching authenticated user or an existing admin may read a record. Only verified admins (or the bootstrapped owner email with `email_verified == true` registering their own UID) may write records. Self-assigned arbitrary roles are strictly blocked.
5. **Default Deny**: Every unlisted path falls through to `allow read, write: if false;`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail)

1. Unauthenticated `create` on `/collections/hack` — denied (`!isAdmin()`).
2. Unauthenticated `update` on `/products/koto-vase-duo` changing `priceUsd: 0.01` — denied (`!isAdmin()`).
3. Unauthenticated `delete` on `/products/koto-vase-duo` — denied (`!isAdmin()`).
4. Unauthenticated `list` on `/orders` to scrape customer emails and addresses — denied (`!isAdmin()`).
5. Guest `create` on `/orders/AS-9999` with `stage: 3` (`Delivered`) — denied (`stage == 0` required on public create).
6. Guest `create` on `/orders/AS-9999` with shadow field `isPaid: true` — denied (`hasOnly` key whitelist).
7. Guest `create` on `/orders/AS-9999` with mismatched `id: "AS-1000"` — denied (`data.id == orderId`).
8. Spoofed admin login with `email: "contact.saimtanveer@gmail.com"` and `email_verified: false` attempting `create` on `/products/p1` — denied (`email_verified == true` strictly enforced).
9. Admin `create` on `/products/p1` referencing nonexistent `collectionId: "ghost"` — denied (`exists(/databases/.../collections/ghost)`).
10. Admin `create` on `/products/p1` with 1,500-char `title` or `variants: []` — denied (boundary limits).
11. Admin `update` on `/orders/AS-1042` attempting to alter immutable `customerEmail` or `totalFormatted` — denied (`affectedKeys().hasOnly(...)` + immutability checks).
12. Path poisoning `create` on `/collections/` with ID containing spaces or > 128 chars — denied (`isValidId()`).
