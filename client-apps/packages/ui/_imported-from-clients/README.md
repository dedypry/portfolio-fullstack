# POS `clients` UI mirror

Full copy of `/POS/apps/clients/packages/ui` for reference and gradual porting.

Dedypry runtime uses **Solid 2 + `@ui-sdk/solid`** under `src/components/ui/`. Components in this folder target **Kobalte / Ark UI (Solid 1.x)** — do not import them directly without an adapter.

Ported into main `@repo/ui` so far:

- `src/components/ui/data-table.tsx`
- `src/components/ui/pagination.tsx` (controlled bar; replaces Kobalte pagination)
- `src/components/ui/table-actions.tsx` (+ `DropdownMenuItem` link support)
- `src/lib/notify.ts` + `src/components/ui/sonner.tsx`