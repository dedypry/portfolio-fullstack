import { createStore } from "solid-js"

export type ToastKind = "success" | "error" | "default"

export type ToastRecord = {
  id: number
  kind: ToastKind
  message: string
  description?: string
}

let nextId = 0

export const [toastStore, setToastStore] = createStore<{
  items: ToastRecord[]
}>({
  items: [],
})

function dismissAfter(id: number, ms = 4500) {
  setTimeout(() => {
    setToastStore((draft) => {
      draft.items = draft.items.filter((t) => t.id !== id)
    })
  }, ms)
}

export function pushToast(
  kind: ToastKind,
  message: string,
  description?: string
): number {
  const id = ++nextId
  setToastStore((draft) => {
    draft.items.push({ id, kind, message, description })
  })
  dismissAfter(id)
  return id
}

export function dismissToast(id: number): void {
  setToastStore((draft) => {
    draft.items = draft.items.filter((t) => t.id !== id)
  })
}
