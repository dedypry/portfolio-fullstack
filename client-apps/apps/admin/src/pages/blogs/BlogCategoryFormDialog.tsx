import { Show, createEffect, createMemo, createSignal } from "solid-js"
import type { AdminBlogCategory } from "@repo/libs"
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  SelectInput,
  TextInput,
  errorNotify,
  notify,
} from "@repo/ui"
import {
  createAdminBlogCategory,
  getErrorMessage,
  updateAdminBlogCategory,
} from "../../lib/api.ts"
import { flattenBlogCategories } from "./category-tree.ts"

export interface BlogCategoryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: AdminBlogCategory[]
  editingId?: string | null
  showOrder?: boolean
  onSaved?: (item: AdminBlogCategory) => void
}

export function BlogCategoryFormDialog(props: BlogCategoryFormDialogProps) {
  const [name, setName] = createSignal("")
  const [parentId, setParentId] = createSignal("")
  const [order, setOrder] = createSignal("0")
  const [saving, setSaving] = createSignal(false)

  const flatRows = createMemo(() => flattenBlogCategories(props.categories))

  const parentOptions = createMemo(() => {
    const exclude = props.editingId
    return [
      { value: "", label: "No parent (top level)" },
      ...flatRows()
        .filter((row) => row.category.id !== exclude)
        .map((row) => ({
          value: row.category.id,
          label: row.label,
        })),
    ]
  })

  const isEdit = () => Boolean(props.editingId)

  createEffect(
    () => [props.open, props.editingId, props.categories] as const,
    ([open, id, list]) => {
      if (!open) return
      if (id) {
        const cat = list.find((c) => c.id === id)
        if (cat) {
          setName(cat.name)
          setParentId(cat.parentId ?? "")
          setOrder(String(cat.order))
          return
        }
      }
      setName("")
      setParentId("")
      setOrder("0")
    }
  )

  const handleSave = async () => {
    const trimmed = name().trim()
    if (!trimmed) {
      errorNotify("Category name is required")
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: trimmed,
        parentId: parentId() || null,
        order: Number(order()) || 0,
      }
      const item = isEdit()
        ? await updateAdminBlogCategory(props.editingId!, payload)
        : await createAdminBlogCategory(payload)
      notify(isEdit() ? "Category updated" : "Category created")
      props.onSaved?.(item)
      props.onOpenChange(false)
    } catch (err) {
      errorNotify(getErrorMessage(err, "Failed to save category"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit() ? "Edit blog category" : "New blog category"}
          </DialogTitle>
        </DialogHeader>

        <div class="space-y-4">
          <TextInput
            label="Name"
            required
            value={name()}
            onValueChange={setName}
            placeholder="e.g. Engineering"
          />
          <SelectInput
            label="Parent category"
            options={parentOptions()}
            optionKey="value"
            optionTitle="label"
            value={parentId()}
            onValueChange={setParentId}
            description="Nest under another category, or leave at top level."
          />
          <Show when={props.showOrder}>
            <TextInput
              label="Sort order"
              type="number"
              min={0}
              value={order()}
              onValueChange={setOrder}
            />
          </Show>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={() => props.onOpenChange(false)}
            disabled={saving()}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="gradient"
            onClick={() => void handleSave()}
            disabled={saving()}
          >
            <Show when={saving()} fallback={isEdit() ? "Save" : "Create"}>
              Saving…
            </Show>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
