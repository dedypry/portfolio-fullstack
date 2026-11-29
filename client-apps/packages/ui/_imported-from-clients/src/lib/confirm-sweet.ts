import Swal, { type SweetAlertIcon } from "sweetalert2"
import { Colors } from "./colors"

export type ConfirmSweatOptions = {
  title?: string
  text?: string
  icon?: SweetAlertIcon
  confirmButtonText?: string
  cancelButtonText?: string
  confirmButtonColor?: string
  destructive?: boolean
}

export async function confirmSweat(
  options: ConfirmSweatOptions = {},
): Promise<boolean> {
  const {
    title = "Apakah Anda yakin?",
    text = "Tindakan ini tidak dapat dibatalkan.",
    icon = "warning",
    confirmButtonText = "Ya, lanjutkan",
    cancelButtonText = "Batal",
    destructive = false,
    confirmButtonColor = destructive ? Colors.error : Colors.primary,
  } = options

  const result = await Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    confirmButtonColor,
    cancelButtonColor: Colors.secondary,
    reverseButtons: true,
  })

  return result.isConfirmed
}

export const confirmSweet = confirmSweat
