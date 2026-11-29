import { Show, createSignal, onSettled } from "solid-js"
import { type AdminProject } from "@repo/libs"
import { Badge, DataTable, TableActions, type DataTableColumn } from "@repo/ui"
import { LinkButton } from "../../components/AdminUi.tsx"
import { PageHeader } from "../../components/FormPrimitives.tsx"
import { PlusIcon, TrashIcon } from "../../components/Icons.tsx"
import { deleteAdminProject, fetchAdminProjects } from "../../lib/api.ts"

export function ProjectsListPage(props: {
  embedded?: boolean
  basePath?: string
}) {
  const basePath = () => props.basePath ?? "/profile/projects"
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

  const columns: DataTableColumn<AdminProject>[] = [
    {
      header: "Project",
      cell: (proj) => (
        <>
          <div class="font-semibold text-white">
            {proj.translations.en.name}
            <Show when={proj.featured}>
              <Badge class="ml-2 border-amber-500/30 bg-amber-500/20 text-[10px] text-amber-300">
                Featured
              </Badge>
            </Show>
          </div>
          <div class="mt-0.5 text-xs text-slate-400">
            {proj.translations.en.tagline}
          </div>
        </>
      ),
    },
    {
      header: "Category",
      cell: (proj) => (
        <span class="text-xs text-slate-300">{proj.category}</span>
      ),
    },
    {
      header: "Order",
      cell: (proj) => (
        <span class="font-mono text-xs text-slate-400">{proj.order}</span>
      ),
    },
    {
      header: "Actions",
      headClass: "text-right",
      cellClass: "text-right",
      cell: (proj) => (
        <TableActions
          actions={[
            { label: "Edit", href: `${basePath()}/${proj.id}/edit` },
            {
              label: "Delete",
              destructive: true,
              icon: <TrashIcon size={13} />,
              onClick: () =>
                void handleDelete(proj.id, proj.translations.en.name),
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
            title="Projects"
            subtitle="Manage featured work and portfolio entries."
            actions={
              <LinkButton
                href={`${basePath()}/new`}
                variant="gradient"
                size="lg"
              >
                <PlusIcon size={15} />
                New project
              </LinkButton>
            }
          />
        }
      >
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-semibold text-white">Projects</h2>
            <p class="mt-0.5 text-xs text-slate-400">
              Featured work and portfolio entries.
            </p>
          </div>
          <LinkButton
            href={`${basePath()}/new`}
            variant="gradient"
            size="default"
          >
            <PlusIcon size={15} />
            New project
          </LinkButton>
        </div>
      </Show>

      <DataTable
        columns={columns}
        data={items()}
        isLoading={loading()}
        emptyMessage="No projects yet."
        class="shadow-none"
      />
    </>
  )
}
