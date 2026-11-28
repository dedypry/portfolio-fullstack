import { For, Show, createSignal, onSettled } from "solid-js"
import { Link, type AdminProject } from "@repo/libs"
import { PageHeader } from "../../components/FormPrimitives.tsx"
import { PlusIcon, TrashIcon } from "../../components/Icons.tsx"
import { deleteAdminProject, fetchAdminProjects } from "../../lib/api.ts"

export function ProjectsListPage() {
  const [items, setItems] = createSignal<AdminProject[]>([])
  const [loading, setLoading] = createSignal(true)

  const load = () => {
    setLoading(true)
    fetchAdminProjects()
      .then((res) => setItems(res))
      .finally(() => setLoading(false))
  }

  onSettled(() => {
    load()
  })

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete project "${name}"?`)) return
    await deleteAdminProject(id)
    load()
  }

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle="Manage featured work and portfolio entries."
        actions={
          <Link href="/projects/new" class="admin-btn-primary">
            <PlusIcon size={15} />
            New project
          </Link>
        }
      />

      <Show
        when={!loading()}
        fallback={
          <div class="h-48 animate-pulse rounded-2xl border border-white/10 bg-white/5" />
        }
      >
        <div class="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-white/10 bg-white/[0.02] text-xs text-slate-400 uppercase">
              <tr>
                <th class="px-5 py-3.5">Project</th>
                <th class="px-5 py-3.5">Category</th>
                <th class="px-5 py-3.5">Order</th>
                <th class="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10">
              <For each={items()}>
                {(proj) => (
                  <tr class="hover:bg-white/[0.02]">
                    <td class="px-5 py-4">
                      <div class="font-semibold text-white">
                        {proj.translations.en.name}
                        <Show when={proj.featured}>
                          <span class="ml-2 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                            Featured
                          </span>
                        </Show>
                      </div>
                      <div class="mt-0.5 text-xs text-slate-400">
                        {proj.translations.en.tagline}
                      </div>
                    </td>
                    <td class="px-5 py-4 text-xs text-slate-300">
                      {proj.category}
                    </td>
                    <td class="px-5 py-4 font-mono text-xs text-slate-400">
                      {proj.order}
                    </td>
                    <td class="px-5 py-4 text-right">
                      <div class="inline-flex items-center gap-2">
                        <Link
                          href={`/projects/${proj.id}/edit`}
                          class="admin-btn-secondary py-1.5 text-xs"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(
                              proj.id,
                              proj.translations.en.name
                            )
                          }
                          class="admin-btn-danger"
                        >
                          <TrashIcon size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </Show>
    </>
  )
}
