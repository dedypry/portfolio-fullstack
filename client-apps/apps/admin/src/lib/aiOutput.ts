import type { AiFieldType } from "@repo/libs"

/** Match backend post-stream cleanup for admin AI assist. */
export function finalizeAiAssistOutput(
  text: string,
  fieldType: AiFieldType
): string {
  let out = text
    .replace(/^```(?:html|md|markdown|text)?\n?/i, "")
    .replace(/\n?```$/i, "")
    .trim()

  const isLongForm = fieldType === "blog.content"

  if (!isLongForm) {
    const metaLine =
      /^(let'?s\b|here'?s\b|note:|output:|variant|try\b|option\b|\d+\s*chars?\.?$|character count)/i
    const kept = out
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !metaLine.test(line))

    if (kept.length > 0) {
      out = kept.join(" ").replace(/\s+/g, " ").trim()
    }

    const quoted = out.match(/[“"]([^”"]{12,})[”"]/)
    if (quoted?.[1] && out.length < quoted[1].length + 40) {
      out = quoted[1].trim()
    }
  }

  out = out.replace(/^["'`]+|["'`]+$/g, "").trim()
  if (!isLongForm) {
    out = out.replace(/\s+/g, " ")
  }
  return out
}
