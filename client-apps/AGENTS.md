# Client Apps Architecture Conventions

## Page Folder Structure

- **Frontend** (`apps/frontend`): one route per `snake_case` folder with `index.tsx`
  - Examples: `src/pages/home/index.tsx`, `src/pages/blog_detail/index.tsx`
- **Admin CRUD resources**: group list + form under a plural folder — `index.tsx` (list) and `create.tsx` (new/edit form)
  - Examples: `apps/admin/src/pages/blogs/index.tsx`, `apps/admin/src/pages/blogs/create.tsx`
  - Same pattern for `projects`, `experiences`, `education`
- Single-route admin pages stay as `feature/index.tsx` (e.g. `dashboard`, `profile`, `skills`, `login`).
- Do NOT use separate `*_list` / `*_form` folders or flat `*Page.tsx` files directly under `src/pages/`.

## Co-located Page Components

- Components that belong exclusively to a single page MUST be placed inside a `components/` subdirectory within that page's folder:
  - Examples: `src/pages/home/components/...`, `src/pages/blog_detail/components/...`
- Only components shared across multiple pages or mounted at the app shell/root (`App.tsx`) stay in `src/components/`.

## Stylesheets (CSS)

- All CSS files in `client-apps` MUST live inside `packages/ui/assets/styles/` (e.g., `styles.css`, `solid-ui.css`, `frontend.css`, `admin.css`).
- Do NOT place `.css` files inside `apps/*/src/`.
- App entrypoints (`apps/*/src/index.tsx`) import their stylesheet via `@repo/ui/assets/styles/<name>.css`.

## UI Components & Form Validation

- Always use components from `@repo/ui` instead of raw HTML form controls (`TextInput`, `TextArea`, `MaskInput` for numbers/currency, `SelectInput`, `Checkbox`, `Switch`, `Dropzone`, `Button`, `Card`, `Alert`, `Badge`, `Dialog`, `Tabs`, `Table`, `Skeleton`, etc.).
- Portfolio chat (“Tanya tentang Dedy”) uses [Solid UI AI Elements](https://www.solid-ui.com/docs/ai-elements): `Message`, `MessageScroller`, `Bubble`, `InputGroup`, plus `Button` for Suggestion chips. Add more via `bun run ui:add --cwd packages/ui <name>`.
- Always validate forms using `valibot` schemas with `createForm` and `valiForm` from `@repo/libs`.

## Environment Files

- Keep `.env` and `.env.example` at the root of `client-apps/` (alongside `apps/` and `packages/`), NOT inside individual `apps/*/`.
- Both `apps/frontend/vite.config.ts` and `apps/admin/vite.config.ts` set `envDir: path.resolve(import.meta.dirname, "../..")` to read from `client-apps/`.



