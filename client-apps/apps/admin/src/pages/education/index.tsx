import { createSignal, onSettled } from "solid-js"
import { type AdminEducation } from "@repo/libs"
import { DataTable, TableActions, type DataTableColumn } from "@repo/ui"
import { LinkButton } from "../../components/AdminUi.tsx"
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

  const columns: DataTableColumn<AdminEducation>[] = [
    {
      header: "Degree & School",
      cell: (edu) => (
        <>
          <div class="font-semibold text-white">{edu.translations.en.degree}</div>
          <div class="mt-0.5 text-xs text-slate-400">
            {edu.school} · {edu.location}
          </div>
        </>
      ),
    },
    {
      header: "Period",
      cell: (edu) => <span class="text-xs text-slate-300">{edu.period}</span>,
    },
    {
      header: "Order",
      cell: (edu) => (
        <span class="font-mono text-xs text-slate-400">{edu.order}</span>
      ),
    },
    {
      header: "Actions",
      headClass: "text-right",
      cellClass: "text-right",
      cell: (edu) => (
        <TableActions
          actions={[
            { label: "Edit", href: `/education/${edu.id}/edit` },
            {
              label: "Delete",
              destructive: true,
              icon: <TrashIcon size={13} />,
              onClick: () => void handleDelete(edu.id, edu.school),
            },
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Education"
        subtitle="Degrees, schools, and courses."
        actions={
          <LinkButton href="/education/new" variant="gradient" size="lg">
            <PlusIcon size={15} />
            New education
          </LinkButton>
        }
      />

      <DataTable
        columns={columns}
        data={items()}
        isLoading={loading()}
        emptyMessage="No education entries yet."
        class="shadow-none"
      />
    </>
  )
}