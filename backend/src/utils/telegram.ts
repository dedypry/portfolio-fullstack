const TELEGRAM_API = "https://api.telegram.org"

export async function sendTelegramMessage(
  chatId: string | number,
  text: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is not configured")
  }

  const res = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => "")
    throw new Error(`Telegram API error (${res.status}): ${body}`)
  }
}

export function getAdmin2faTelegramChatId(): string {
  return process.env.ADMIN_2FA_TELEGRAM_CHAT_ID?.trim() || "961868249"
}
