import { toast } from "solid-sonner"

export function notify(message: string, description?: string): void {
  toast.success(message, {
    description,
    position: "top-right",
  })
}

export function errorNotify(
  error: unknown,
  fallbackMessage = "Terjadi kesalahan",
): void {
  const message =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message || fallbackMessage
        : fallbackMessage

  toast.error(message, {
    position: "top-right",
  })
}
