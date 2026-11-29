import { Show, createSignal, onSettled } from "solid-js"
import { type AdminEducation } from "@repo/libs"
import { DataTable, TableActions, type DataTableColumn } from "@repo/ui"
import { LinkButton } from "../../components/AdminUi.tsx"
import { PageHeader } from "../../components/FormPrimitives.tsx"
import { PlusIcon, TrashIcon } from "../../components/Icons.tsx"
import { deleteAdminEducation, fetchAdminEducationList } from "../../lib/api.ts"

export function EducationListPage(props: {
  embedded?: boolean
  basePath?: string
}) {
  const basePath = () => props.basePath ?? "/profile/education"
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
          <div class="font-semibold text-white">
            {edu.translations.en.degree}
          </div>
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
            { label: "Edit", href: `${basePath()}/${edu.id}/edit` },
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
      <Show
        when={props.embedded}
        fallback={
          <PageHeader
            title="Education"
            subtitle="Degrees, schools, and courses."
            actions={
              <LinkButton
                href={`${basePath()}/new`}
                variant="gradient"
                size="lg"
              >
                <PlusIcon size={15} />
                New education
              </LinkButton>
            }
          />
        }
      >
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-semibold text-white">Education</h2>
            <p class="mt-0.5 text-xs text-slate-400">
              Degrees, schools, and courses.
            </p>
          </div>
          <LinkButton
            href={`${basePath()}/new`}
            variant="gradient"
            size="default"
          >
            <PlusIcon size={15} />
            New education
          </LinkButton>
        </div>
      </Show>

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
