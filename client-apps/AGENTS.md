# Client Apps Architecture Conventions

## Page Folder Structure

- Every page inside `apps/*/src/pages/` MUST live in its own `snake_case` folder with an `index.tsx` entry file:
  - Examples: `src/pages/blog_form/index.tsx`, `src/pages/home/index.tsx`, `src/pages/blog_detail/index.tsx`
- Do NOT place flat `*Page.tsx` files directly inside `src/pages/`.

## Co-located Page Components

- Components that belong exclusively to a single page MUST be placed inside a `components/` subdirectory within that page's folder:
  - Examples: `src/pages/blog_form/components/...`, `src/pages/home/components/...`, `src/pages/blog_detail/components/...`
- Only components shared across multiple pages or mounted at the app shell/root (`App.tsx`) stay in `src/components/`.

## Stylesheets (CSS)

- All CSS files in `client-apps` MUST live inside `packages/ui/assets/styles/` (e.g., `styles.css`, `solid-ui.css`, `frontend.css`, `admin.css`).
- Do NOT place `.css` files inside `apps/*/src/`.
- App entrypoints (`apps/*/src/index.tsx`) import their stylesheet via `@repo/ui/assets/styles/<name>.css`.

## UI Components & Form Validation

- Always use components from `@repo/ui` instead of raw HTML form controls (`TextInput`, `TextArea`, `MaskInput` for numbers/currency, `SelectInput`, `Checkbox`, `Switch`, `Dropzone`, `Button`, `Card`, `Alert`, `Badge`, `Dialog`, `Tabs`, `Table`, `Skeleton`, etc.).
- Always validate forms using `valibot` schemas with `createForm` and `valiForm` from `@repo/libs`.

## Environment Files

- Keep `.env` and `.env.example` at the root of `client-apps/` (alongside `apps/` and `packages/`), NOT inside individual `apps/*/`.
- Both `apps/frontend/vite.config.ts` and `apps/admin/vite.config.ts` set `envDir: path.resolve(import.meta.dirname, "../..")` to read from `client-apps/`.



