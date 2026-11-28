import { For, Show, createSignal, onSettled } from "solid-js"
import { Link, type AdminEducation } from "@repo/libs"
import { PageHeader } from "../../components/FormPrimitives.tsx"
import { PlusIcon, TrashIcon } from "../../components/Icons.tsx"
import { deleteAdminEducation, fetchAdminEducationList } from "../../lib/api.ts"

export function EducationListPage() {
  const [items, setItems] = createSignal<AdminEducation[]>([])
  const [loading, setLoading] = createSignal(true)

  const load = () => {
    setLoading(true)
    fetchAdminEducationList()
      .then((res) => setItems(res))
      .finally(() => setLoading(false))
  }

  onSettled(() => {
    load()
  })

  const handleDelete = async (id: string, school: string) => {
    if (!confirm(`Delete education entry "${school}"?`)) return
    await deleteAdminEducation(id)
    load()
  }

  return (
    <>
      <PageHeader
        title="Education"
        subtitle="Degrees, schools, and courses."
        actions={
          <Link href="/education/new" class="admin-btn-primary">
            <PlusIcon size={15} />
            New education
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
                <th class="px-5 py-3.5">Degree &amp; School</th>
                <th class="px-5 py-3.5">Period</th>
                <th class="px-5 py-3.5">Order</th>
                <th class="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10">
              <For each={items()}>
                {(edu) => (
                  <tr class="hover:bg-white/[0.02]">
                    <td class="px-5 py-4">
                      <div class="font-semibold text-white">
                        {edu.translations.en.degree}
                      </div>
                      <div class="mt-0.5 text-xs text-slate-400">
                        {edu.school} · {edu.location}
                      </div>
                    </td>
                    <td class="px-5 py-4 text-xs text-slate-300">
                      {edu.period}
                    </td>
                    <td class="px-5 py-4 font-mono text-xs text-slate-400">
                      {edu.order}
                    </td>
                    <td class="px-5 py-4 text-right">
                      <div class="inline-flex items-center gap-2">
                        <Link
                          href={`/education/${edu.id}/edit`}
                          class="admin-btn-secondary py-1.5 text-xs"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleDelete(edu.id, edu.school)}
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
