import { pushToast } from "./toast-store.ts"

export function notify(message: string, description?: string): void {
  pushToast("success", message, description)
}

export function errorNotify(
  error: unknown,
  fallbackMessage = "Something went wrong"
): void {
  const message =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message || fallbackMessage
        : fallbackMessage

  pushToast("error", message)
}
