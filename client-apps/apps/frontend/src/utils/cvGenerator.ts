import type { jsPDF } from "jspdf"
import type { Language, PortfolioResponse } from "@repo/libs/api"
import { DEFAULT_PROFILE_AVATAR, resolveProfileAvatarUrl } from "@repo/utils"
import { frontendEn } from "../i18n/en.ts"
import { frontendId } from "../i18n/id.ts"
import { fetchPortfolio } from "../lib/api.ts"

// A4 portrait in points
const PAGE_W = 595.28
const PAGE_H = 841.89
const MARGIN_X = 36
const MARGIN_TOP = 38
const MARGIN_BOTTOM = 46

// Two-column layout geometry
const LEFT_X = MARGIN_X
const LEFT_W = 158
const RIGHT_X = 216
const RIGHT_W = PAGE_W - MARGIN_X - RIGHT_X

const PHOTO_SIZE = 66

const COLOR = {
  ink: [17, 24, 39] as const,
  body: [55, 65, 81] as const,
  muted: [107, 114, 128] as const,
  primary: [67, 56, 202] as const,
  divider: [209, 213, 219] as const,
  white: [255, 255, 255] as const,
}

type Rgb = readonly [number, number, number]
type Cursor = { y: number }

function setFill(doc: jsPDF, c: Rgb) {
  doc.setFillColor(c[0], c[1], c[2])
}

function setText(doc: jsPDF, c: Rgb) {
  doc.setTextColor(c[0], c[1], c[2])
}

function setDraw(doc: jsPDF, c: Rgb) {
  doc.setDrawColor(c[0], c[1], c[2])
}

function ensureRightSpace(doc: jsPDF, cursor: Cursor, needed: number) {
  if (cursor.y + needed > PAGE_H - MARGIN_BOTTOM) {
    doc.addPage()
    cursor.y = MARGIN_TOP
  }
}

async function loadSquareAvatarDataUrl(src: string): Promise<string | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null
  }
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = "anonymous"
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error("Failed to load avatar"))
      el.src = src
    })

    const size = 240
    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")
    if (!ctx) return null

    const crop = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = Math.max(0, (img.naturalWidth - crop) / 2)
    const sy = Math.max(0, (img.naturalHeight - crop) * 0.15)

    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, size, size)
    ctx.drawImage(img, sx, sy, crop, crop, 0, 0, size, size)
    return canvas.toDataURL("image/jpeg", 0.92)
  } catch {
    return null
  }
}

function drawColumnHeading(
  doc: jsPDF,
  x: number,
  y: number,
  title: string
): number {
  doc.setFont("helvetica", "bold")
  doc.setFontSize(10.5)
  setText(doc, COLOR.ink)
  doc.text(title.toUpperCase(), x, y)
  return y + 16
}

function drawWrappedBlock(
  doc: jsPDF,
  text: string,
  opts: {
    x: number
    width: number
    cursor: Cursor
    fontSize?: number
    lineHeightFactor?: number
    bold?: boolean
    color?: Rgb
    paginate?: boolean
  }
) {
  const {
    x,
    width,
    cursor,
    fontSize = 8.3,
    lineHeightFactor = 1.4,
    bold = false,
    color = COLOR.body,
    paginate = false,
  } = opts

  doc.setFont("helvetica", bold ? "bold" : "normal")
  doc.setFontSize(fontSize)
  setText(doc, color)

  const lines = doc.splitTextToSize(text, width) as string[]
  const lineH = fontSize * lineHeightFactor

  for (const line of lines) {
    if (paginate) ensureRightSpace(doc, cursor, lineH)
    doc.text(line, x, cursor.y)
    cursor.y += lineH
  }
}

function drawLabeledField(
  doc: jsPDF,
  x: number,
  y: number,
  maxWidth: number,
  label: string,
  value: string,
  opts?: { linkUrl?: string }
): number {
  doc.setFontSize(8.3)
  doc.setFont("helvetica", "bold")
  setText(doc, COLOR.primary)
  doc.text(label, x, y)

  const labelW = doc.getTextWidth(label + " ")
  const valueX = x + labelW
  const availW = Math.max(60, maxWidth - labelW)

  doc.setFont("helvetica", "normal")
  setText(doc, opts?.linkUrl ? COLOR.primary : COLOR.body)

  if (opts?.linkUrl) {
    const clipped = doc.splitTextToSize(value, availW) as string[]
    doc.textWithLink(clipped[0] ?? value, valueX, y, { url: opts.linkUrl })
    return y + 12
  }

  const lines = doc.splitTextToSize(value, availW) as string[]
  let nextY = y
  for (const line of lines) {
    doc.text(line, valueX, nextY)
    nextY += 11
  }
  return nextY + 1
}

export async function generateCV(
  lang: Language = "en",
  existingData?: PortfolioResponse | null
): Promise<void> {
  const data = existingData ?? (await fetchPortfolio(lang))
  const dict = lang === "id" ? frontendId : frontendEn
  const { default: JsPDF } = await import("jspdf")

  const doc = new JsPDF({
    unit: "pt",
    format: "a4",
    compress: true,
  })

  const { profile, experiences, projects, education, skillGroups } = data
  const avatarDataUrl =
    (await loadSquareAvatarDataUrl(
      resolveProfileAvatarUrl(profile.avatarUrl)
    ).catch(() => null)) ??
    (await loadSquareAvatarDataUrl(DEFAULT_PROFILE_AVATAR))

  // ─── Header (Page 1, full width) ────────────────────────────────────────────
  if (avatarDataUrl) {
    doc.addImage(
      avatarDataUrl,
      "JPEG",
      MARGIN_X,
      MARGIN_TOP,
      PHOTO_SIZE,
      PHOTO_SIZE
    )
  }

  const infoX = MARGIN_X + PHOTO_SIZE + 18
  doc.setFont("helvetica", "bold")
  doc.setFontSize(20)
  setText(doc, COLOR.ink)
  doc.text(profile.name.toUpperCase(), infoX, MARGIN_TOP + 18)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(10.5)
  setText(doc, COLOR.primary)
  doc.text(profile.role, infoX, MARGIN_TOP + 34)

  const col1X = infoX
  const col2X = 344
  const contactY1 = MARGIN_TOP + 52
  const contactY2 = contactY1 + 12

  drawLabeledField(
    doc,
    col1X,
    contactY1,
    col2X - col1X - 12,
    dict.pdf.email,
    profile.email
  )
  drawLabeledField(
    doc,
    col1X,
    contactY2,
    col2X - col1X - 12,
    dict.pdf.phone,
    profile.phone
  )

  const rightHeaderW = PAGE_W - MARGIN_X - col2X
  drawLabeledField(
    doc,
    col2X,
    contactY1,
    rightHeaderW,
    dict.pdf.location,
    profile.location
  )
  drawLabeledField(
    doc,
    col2X,
    contactY2,
    rightHeaderW,
    dict.pdf.linkedin,
    profile.linkedin.replace(/^https?:\/\//, ""),
    { linkUrl: profile.linkedin }
  )

  const dividerY = MARGIN_TOP + PHOTO_SIZE + 16
  setDraw(doc, COLOR.divider)
  doc.setLineWidth(0.75)
  doc.line(MARGIN_X, dividerY, PAGE_W - MARGIN_X, dividerY)

  const columnsStartY = dividerY + 22

  // ─── Left Sidebar (Page 1) ──────────────────────────────────────────────────
  const leftCursor: Cursor = { y: columnsStartY }

  // Summary
  leftCursor.y = drawColumnHeading(doc, LEFT_X, leftCursor.y, dict.pdf.summary)
  drawWrappedBlock(doc, profile.description, {
    x: LEFT_X,
    width: LEFT_W,
    cursor: leftCursor,
    fontSize: 8.3,
    lineHeightFactor: 1.42,
    color: COLOR.body,
  })
  leftCursor.y += 16

  // Skills
  const activeGroups = skillGroups.filter((g) => g.skills.length > 0)
  if (activeGroups.length > 0) {
    leftCursor.y = drawColumnHeading(doc, LEFT_X, leftCursor.y, dict.pdf.skills)
    for (const group of activeGroups) {
      doc.setFont("helvetica", "bold")
      doc.setFontSize(8)
      setText(doc, COLOR.primary)
      doc.text(group.title.toUpperCase(), LEFT_X, leftCursor.y)
      leftCursor.y += 10.5

      drawWrappedBlock(doc, group.skills.join(", "), {
        x: LEFT_X,
        width: LEFT_W,
        cursor: leftCursor,
        fontSize: 8,
        lineHeightFactor: 1.38,
        color: COLOR.body,
      })
      leftCursor.y += 8
    }
    leftCursor.y += 8
  }

  // Education
  if (education.length > 0) {
    leftCursor.y = drawColumnHeading(
      doc,
      LEFT_X,
      leftCursor.y,
      dict.pdf.education
    )
    for (const edu of education) {
      drawWrappedBlock(doc, edu.degree, {
        x: LEFT_X,
        width: LEFT_W,
        cursor: leftCursor,
        fontSize: 8.5,
        lineHeightFactor: 1.32,
        bold: true,
        color: COLOR.ink,
      })
      drawWrappedBlock(doc, edu.school, {
        x: LEFT_X,
        width: LEFT_W,
        cursor: leftCursor,
        fontSize: 8.3,
        lineHeightFactor: 1.32,
        color: COLOR.body,
      })
      drawWrappedBlock(doc, `${edu.period} · ${edu.location}`, {
        x: LEFT_X,
        width: LEFT_W,
        cursor: leftCursor,
        fontSize: 8,
        lineHeightFactor: 1.32,
        color: COLOR.muted,
      })
      leftCursor.y += 8
    }
  }

  // ─── Right Main Column (multi-page flow) ────────────────────────────────────
  const rightCursor: Cursor = { y: columnsStartY }

  // Experience
  if (experiences.length > 0) {
    rightCursor.y = drawColumnHeading(
      doc,
      RIGHT_X,
      rightCursor.y,
      dict.pdf.experience
    )

    for (const item of experiences) {
      ensureRightSpace(doc, rightCursor, 44)

      doc.setFont("helvetica", "bold")
      doc.setFontSize(9.5)
      setText(doc, COLOR.ink)
      doc.text(item.role, RIGHT_X, rightCursor.y)

      doc.setFont("helvetica", "normal")
      doc.setFontSize(8.3)
      setText(doc, COLOR.primary)
      doc.text(item.period, PAGE_W - MARGIN_X, rightCursor.y, {
        align: "right",
      })
      rightCursor.y += 11.5

      doc.setFont("helvetica", "normal")
      doc.setFontSize(8.3)
      setText(doc, COLOR.muted)
      doc.text(`${item.company} · ${item.location}`, RIGHT_X, rightCursor.y)
      rightCursor.y += 12

      // Highlights bullets
      const bulletIndent = 14
      const bulletFontSize = 8.1
      const bulletLineH = bulletFontSize * 1.36

      for (const highlight of item.highlights) {
        doc.setFont("helvetica", "normal")
        doc.setFontSize(bulletFontSize)
        const lines = doc.splitTextToSize(
          highlight,
          RIGHT_W - bulletIndent
        ) as string[]
        const blockH = lines.length * bulletLineH + 2
        ensureRightSpace(doc, rightCursor, Math.min(blockH, bulletLineH * 2))

        setFill(doc, COLOR.ink)
        doc.circle(RIGHT_X + 3, rightCursor.y - 2.6, 1.5, "F")

        setText(doc, COLOR.body)
        for (const line of lines) {
          ensureRightSpace(doc, rightCursor, bulletLineH)
          doc.text(line, RIGHT_X + bulletIndent, rightCursor.y)
          rightCursor.y += bulletLineH
        }
        rightCursor.y += 1.5
      }

      if (item.stack.length > 0) {
        rightCursor.y += 2
        drawWrappedBlock(
          doc,
          `${dict.pdf.techStack} ${item.stack.join(" · ")}`,
          {
            x: RIGHT_X,
            width: RIGHT_W,
            cursor: rightCursor,
            fontSize: 7.8,
            lineHeightFactor: 1.35,
            color: COLOR.primary,
            paginate: true,
          }
        )
      }

      rightCursor.y += 10
    }
  }

  // Selected Projects (top 5, featured first)
  const selectedProjects = [
    ...projects.filter((p) => p.featured),
    ...projects.filter((p) => !p.featured),
  ].slice(0, 5)

  if (selectedProjects.length > 0) {
    rightCursor.y += 8
    ensureRightSpace(doc, rightCursor, 56)
    rightCursor.y = drawColumnHeading(
      doc,
      RIGHT_X,
      rightCursor.y,
      dict.pdf.projects
    )

    for (const proj of selectedProjects) {
      ensureRightSpace(doc, rightCursor, 44)

      doc.setFont("helvetica", "bold")
      doc.setFontSize(8.8)
      setText(doc, COLOR.ink)
      doc.text(`• ${proj.name}`, RIGHT_X, rightCursor.y)
      rightCursor.y += 11

      drawWrappedBlock(doc, proj.description, {
        x: RIGHT_X + 8,
        width: RIGHT_W - 8,
        cursor: rightCursor,
        fontSize: 8.1,
        lineHeightFactor: 1.36,
        color: COLOR.body,
        paginate: true,
      })

      if (proj.stack.length > 0) {
        rightCursor.y += 1
        drawWrappedBlock(doc, `${dict.pdf.tech} ${proj.stack.join(" · ")}`, {
          x: RIGHT_X + 8,
          width: RIGHT_W - 8,
          cursor: rightCursor,
          fontSize: 7.8,
          lineHeightFactor: 1.35,
          color: COLOR.muted,
          paginate: true,
        })
      }

      rightCursor.y += 9
    }
  }

  // ─── Footer across all pages ────────────────────────────────────────────────
  const totalPages = doc.getNumberOfPages()
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i)
    setFill(doc, COLOR.white)
    doc.rect(0, PAGE_H - 34, PAGE_W, 34, "F")

    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    setText(doc, COLOR.muted)
    doc.text(`${profile.name} · ${profile.email}`, MARGIN_X, PAGE_H - 20)

    const pageOf = dict.pdf.pageOf
      .replace("{{n}}", String(i))
      .replace("{{total}}", String(totalPages))
    doc.text(pageOf, PAGE_W - MARGIN_X, PAGE_H - 20, { align: "right" })
  }

  const safeName = profile.name.replace(/\s+/g, "-")
  doc.save(`${safeName}-CV-${lang.toUpperCase()}.pdf`)
}
