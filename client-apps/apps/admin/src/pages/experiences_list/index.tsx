import { For, Show, createSignal, onSettled } from "solid-js"
import { Link, type AdminExperience } from "@repo/libs"
import { PageHeader } from "../../components/FormPrimitives.tsx"
import { PlusIcon, TrashIcon } from "../../components/Icons.tsx"
import { deleteAdminExperience, fetchAdminExperiences } from "../../lib/api.ts"

export function ExperiencesListPage() {
  const [items, setItems] = createSignal<AdminExperience[]>([])
  const [loading, setLoading] = createSignal(true)

  const load = () => {
    setLoading(true)
    fetchAdminExperiences()
      .then((res) => setItems(res))
      .finally(() => setLoading(false))
  }

  onSettled(() => {
    load()
  })

  const handleDelete = async (id: string, company: string) => {
    if (!confirm(`Delete experience at "${company}"?`)) return
    await deleteAdminExperience(id)
    load()
  }

  return (
    <>
      <PageHeader
        title="Experiences"
        subtitle="Career timeline entries displayed on your portfolio and CV."
        actions={
          <Link href="/experiences/new" class="admin-btn-primary">
            <PlusIcon size={15} />
            New experience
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
                <th class="px-5 py-3.5">Role &amp; Company</th>
                <th class="px-5 py-3.5">Period</th>
                <th class="px-5 py-3.5">Type</th>
                <th class="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10">
              <For each={items()}>
                {(exp) => (
                  <tr class="hover:bg-white/[0.02]">
                    <td class="px-5 py-4">
                      <div class="font-semibold text-white">
                        {exp.translations.en.role}
                      </div>
                      <div class="mt-0.5 text-xs text-slate-400">
                        {exp.company} · {exp.location}
                      </div>
                    </td>
                    <td class="px-5 py-4 text-xs text-slate-300">
                      {exp.period}
                    </td>
                    <td class="px-5 py-4 text-xs text-slate-400">{exp.type}</td>
                    <td class="px-5 py-4 text-right">
                      <div class="inline-flex items-center gap-2">
                        <Link
                          href={`/experiences/${exp.id}/edit`}
                          class="admin-btn-secondary py-1.5 text-xs"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(exp.id, exp.company)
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
