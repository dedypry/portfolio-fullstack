import { createMemo, createSignal, onSettled } from "solid-js"
import { SelectInput, errorNotify } from "@repo/ui"
import type { AdminBlogCategory } from "@repo/libs"
import { fetchAdminBlogCategories } from "../../lib/api.ts"
import { flattenBlogCategories } from "./category-tree.ts"
import { BlogCategoryFormDialog } from "./BlogCategoryFormDialog.tsx"

const CREATE_NEW = "__create_new__"

interface BlogCategorySelectProps {
  value: string | null
  onValueChange: (value: string | null) => void
  label?: string
  required?: boolean
  isInvalid?: boolean
  errorMessage?: string
}

export function BlogCategorySelect(props: BlogCategorySelectProps) {
  const [categories, setCategories] = createSignal<AdminBlogCategory[]>([])
  const [loading, setLoading] = createSignal(true)
  const [dialogOpen, setDialogOpen] = createSignal(false)

  const reload = () => {
    setLoading(true)
    fetchAdminBlogCategories()
      .then(setCategories)
      .catch(() => errorNotify("Failed to load categories"))
      .finally(() => setLoading(false))
  }

  onSettled(reload)

  const flatRows = createMemo(() => flattenBlogCategories(categories()))

  const selectOptions = createMemo(() => [
    { value: "", label: "No category" },
    ...flatRows().map((row) => ({
      value: row.category.id,
      label: row.label,
    })),
    { value: CREATE_NEW, label: "Create new category…" },
  ])

  const handleSelect = (val: string) => {
    if (val === CREATE_NEW) {
      setDialogOpen(true)
      return
    }
    props.onValueChange(val === "" ? null : val)
  }

  return (
    <>
      <SelectInput
        label={props.label ?? "Category"}
        required={props.required}
        placeholder={loading() ? "Loading…" : "Select category (optional)"}
        options={selectOptions()}
        optionKey="value"
        optionTitle="label"
        value={props.value ?? ""}
        disabled={loading()}
        onValueChange={handleSelect}
        isInvalid={props.isInvalid}
        errorMessage={props.errorMessage}
        description='Pick a category or choose "Create new category…" if yours is not listed.'
      />

      <BlogCategoryFormDialog
        open={dialogOpen()}
        onOpenChange={setDialogOpen}
        categories={categories()}
        onSaved={(item) => {
          setCategories((prev) => [...prev, item])
          props.onValueChange(item.id)
        }}
      />
    </>
  )
}
