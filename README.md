# Apex Next — Enterprise ERP & HRMS Frontend

Next.js (App Router, strict TypeScript) frontend for the **Apex Infinity** platform (`apex-framework` backend).

## Stack
- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict)
- **State & Data**: TanStack Query v5, Zustand, Axios (`apiClient`), React Hook Form + Zod
- **Data Grid**: AG Grid Community + SheetJS (`xlsx`)
- **Offline / Master Cache**: `idb` (IndexedDB) + Web Crypto API (AES-GCM 256-bit)
- **Realtime Sync**: Socket.IO Client (`master.signal`) + Web Locks + `BroadcastChannel`

---

## Folder Structure
- `src/app/` — App Router pages (`(dashboard)/customers`, `organizations`, `employees`, `products`, auth routes)
- `src/components/` — Reusable UI kit (`ui/`), `<DataGrid />`, `<SchemaForm />`, `<MasterSyncStatus />`, `layout/` (Route & Tab modes), `providers/`
- `src/config/` — `api-endpoints.ts` (1:1 backend registry), `navigation.ts`, `master-registry.ts`, `modules/*.config.tsx`
- `src/hooks/` — `useMaster`, `useMasterOptions`, navigation & grid hooks
- `src/lib/` — `api/client.ts` (auth/refresh/retry), `master-cache/` (`crypto.ts`, `idb-store.ts`, `signal-client.ts`)
- `src/services/` — `master-store.ts`, `auth.service.ts`, module CRUD services & lookup hooks
- `src/store/` — Zustand stores (`auth-store`, `nav-mode-store`, `tabs-store`, `theme-store`, `toast-store`)

---

## Encrypted Master Data Cache & Signal Sync

### 1. Organization-Scoped Storage & Encryption at Rest
- Each authenticated `(userId, orgId)` pair gets an isolated IndexedDB database: `apex_${orgId}_${userId}`.
- On login / token refresh (or page reload via `GET /api/v1/auth/cache-key`), the server derives a 256-bit `cacheKey` using HKDF-SHA256 (`sessionId:orgId`) and returns it to the client.
- The client imports it as a **non-extractable** `AES-GCM` `CryptoKey` held **strictly in JS memory** (never stored in `localStorage`, `sessionStorage`, or `IndexedDB`).
- Every cached record is encrypted with a unique random 12-byte IV per write.
- On logout, org switch, or token expiry, the in-memory key is destroyed, Socket.IO disconnects, and the IndexedDB database is deleted.

> **Security Boundary**: AES-GCM encryption in IndexedDB protects master data **at rest on disk** (shared machines, copied browser profiles). It does **not** protect against XSS executing in the same origin. Strict Content-Security-Policy (CSP) headers are configured in `next.config.ts` as a complementary control.

### 2. Master Registry (`src/config/master-registry.ts`)
- **Cached (`cache: true`)**: `category`, `sub_category` (`dependsOn: ['category']`), `brand`, `unit`, `tax_rate`, `warranty_plan`, `product_condition`, `tag`, `department`, `supplier_category`, `master_types` (global), `branches`, `roles`, `departments`, `designations`, `shifts`, `holidays`, `products` (lean fields).
- **Live-only (`cache: false`)**: `users`, `customers`, `suppliers`, `accounts`, `invoices`, `payments`, `emis`, `purchases`, `sales`, `sales-returns`, `purchase-returns`.

### 3. Signal-Driven Sync & Multi-Tab Leader Election
- `MasterSignalClient` uses `navigator.locks` + `BroadcastChannel` so **only one leader tab** holds the Socket.IO connection and writes to IndexedDB.
- Subscribes to `master.signal` in room `org:{orgId}` (`master.created`, `master.updated`, `master.deleted`, `master.locked`, `master.unlocked`, `master.bulkChanged`, `master.invalidateCategory`, `master.invalidateAll`).
- Deduplicates own actions via `X-Client-Request-Id` and performs version-gap catch-up via `GET /api/v1/master/sync-state` on reconnect.

---

## Getting Started

```bash
pnpm install
pnpm dev
```

Environment variables (`.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

Verification:
```bash
pnpm typecheck
pnpm lint
pnpm build
```
