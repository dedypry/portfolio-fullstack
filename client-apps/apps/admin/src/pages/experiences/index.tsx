import { createSignal, onSettled } from "solid-js"
import { type AdminExperience } from "@repo/libs"
import { DataTable, TableActions, type DataTableColumn } from "@repo/ui"
import { LinkButton } from "../../components/AdminUi.tsx"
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

  const columns: DataTableColumn<AdminExperience>[] = [
    {
      header: "Role & Company",
      cell: (exp) => (
        <>
          <div class="font-semibold text-white">{exp.translations.en.role}</div>
          <div class="mt-0.5 text-xs text-slate-400">
            {exp.company} · {exp.location}
          </div>
        </>
      ),
    },
    {
      header: "Period",
      cell: (exp) => <span class="text-xs text-slate-300">{exp.period}</span>,
    },
    {
      header: "Type",
      cell: (exp) => <span class="text-xs text-slate-400">{exp.type}</span>,
    },
    {
      header: "Actions",
      headClass: "text-right",
      cellClass: "text-right",
      cell: (exp) => (
        <TableActions
          actions={[
            { label: "Edit", href: `/experiences/${exp.id}/edit` },
            {
              label: "Delete",
              destructive: true,
              icon: <TrashIcon size={13} />,
              onClick: () => void handleDelete(exp.id, exp.company),
            },
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Experiences"
        subtitle="Career timeline entries displayed on your portfolio and CV."
        actions={
          <LinkButton href="/experiences/new" variant="gradient" size="lg">
            <PlusIcon size={15} />
            New experience
          </LinkButton>
        }
      />

      <DataTable
        columns={columns}
        data={items()}
        isLoading={loading()}
        emptyMessage="No experience entries yet."
        class="shadow-none"
      />
    </>
  )
}