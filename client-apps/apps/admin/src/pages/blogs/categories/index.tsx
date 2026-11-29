import { createMemo, createSignal, onSettled } from "solid-js"
import type { AdminBlogCategory } from "@repo/libs"
import {
  Button,
  DataTable,
  TableActions,
  errorNotify,
  notify,
  type DataTableColumn,
} from "@repo/ui"
import { PageHeader } from "../../../components/FormPrimitives.tsx"
import { LinkButton } from "../../../components/AdminUi.tsx"
import { PencilIcon, PlusIcon, TrashIcon } from "../../../components/Icons.tsx"
import {
  deleteAdminBlogCategory,
  fetchAdminBlogCategories,
  getErrorMessage,
} from "../../../lib/api.ts"
import { BlogCategoryFormDialog } from "../BlogCategoryFormDialog.tsx"
import {
  flattenBlogCategories,
  parentCategoryName,
  type FlatBlogCategoryRow,
} from "../category-tree.ts"

export function BlogCategoriesPage() {
  const [categories, setCategories] = createSignal<AdminBlogCategory[]>([])
  const [loading, setLoading] = createSignal(true)
  const [dialogOpen, setDialogOpen] = createSignal(false)
  const [editingId, setEditingId] = createSignal<string | null>(null)

  const load = () => {
    setLoading(true)
    fetchAdminBlogCategories()
      .then(setCategories)
      .catch((err) =>
        errorNotify(getErrorMessage(err, "Failed to load categories"))
      )
      .finally(() => setLoading(false))
  }

  onSettled(load)

  const tableRows = createMemo(() => flattenBlogCategories(categories()))

  const openCreate = () => {
    setEditingId(null)
    setDialogOpen(true)
  }

  const openEdit = (row: FlatBlogCategoryRow) => {
    setEditingId(row.category.id)
    setDialogOpen(true)
  }

  const handleDelete = async (row: FlatBlogCategoryRow) => {
    if (
      !confirm(
        `Delete category "${row.category.name}"? Child categories and assigned posts must be cleared first.`
      )
    ) {
      return
    }
    try {
      await deleteAdminBlogCategory(row.category.id)
      notify("Category deleted")
      if (editingId() === row.category.id) setEditingId(null)
      load()
    } catch (err) {
      errorNotify(getErrorMessage(err, "Failed to delete category"))
    }
  }

  const columns: DataTableColumn<FlatBlogCategoryRow>[] = [
    {
      header: "Name",
      cell: (row) => (
        <div style={{ "padding-left": `${row.depth * 12}px` }}>
          <div class="font-medium text-white">{row.category.name}</div>
          <div class="font-mono text-xs text-slate-500">
            {row.category.slug}
          </div>
        </div>
      ),
    },
    {
      header: "Parent",
      cell: (row) => (
        <span class="text-sm text-slate-400">
          {parentCategoryName(categories(), row.category.parentId)}
        </span>
      ),
    },
    {
      header: "Order",
      cell: (row) => (
        <span class="text-sm text-slate-400">{row.category.order}</span>
      ),
    },
    {
      header: "Actions",
      headClass: "text-right",
      cellClass: "text-right",
      cell: (row) => (
        <TableActions
          actions={[
            {
              label: "Edit",
              icon: <PencilIcon size={13} />,
              onClick: () => openEdit(row),
            },
            {
              label: "Delete",
              destructive: true,
              icon: <TrashIcon size={13} />,
              onClick: () => void handleDelete(row),
            },
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Blog categories"
        subtitle="Nested categories use parent_id — depth is unlimited."
        actions={
          <div class="flex flex-wrap gap-2">
            <Button type="button" variant="gradient" onClick={openCreate}>
              <PlusIcon size={16} class="mr-1.5" />
              New category
            </Button>
            <LinkButton href="/blogs" variant="secondary">
              Back to posts
            </LinkButton>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={tableRows()}
        isLoading={loading()}
        paginate
        defaultPageSize={10}
        emptyMessage='No categories yet. Click "New category" to add one.'
      />

      <BlogCategoryFormDialog
        open={dialogOpen()}
        onOpenChange={setDialogOpen}
        categories={categories()}
        editingId={editingId()}
        showOrder
        onSaved={() => load()}
      />
    </>
  )
}
