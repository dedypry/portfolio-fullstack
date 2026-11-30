import { createEffect } from "solid-js"

export interface MetaSEOProps {
  title?: string
  description?: string
  image?: string
  url?: string
  type?: "website" | "article"
  publishedAt?: string
  author?: string
}

export function MetaSEO(props: MetaSEOProps) {
  createEffect(
    () => [props.title, props.description, props.image, props.url, props.type] as const,
    () => {
    const defaultTitle = "Dedy Priyatna · Lead E-Commerce Engineer & Full-Stack Architect"
    const defaultDesc =
      "Portofolio & Blog Resmi Dedy Priyatna (Dedy Pry) — Full-Stack Architect & Lead E-Commerce Engineer. Pembahasan mendalam seputar arsitektur sistem, microservices, AI, dan software engineering."
    const defaultImg = "https://dedypry.site/profile.webp"
    const siteName = "dedypry.site"

    const rawTitle = props.title?.trim()
    const title = rawTitle
      ? rawTitle.includes("Dedy Priyatna")
        ? rawTitle
        : `${rawTitle} · Dedy Priyatna`
      : defaultTitle

    const description = props.description?.trim() || defaultDesc
    const image = props.image?.trim() || defaultImg
    const currentUrl =
      props.url?.trim() ||
      (typeof window !== "undefined"
        ? window.location.href
        : "https://dedypry.site")
    const type = props.type || "website"

    // 1. Dynamic Title
    document.title = title

    // Helper functions to manage meta & link tags
    const setMeta = (
      selector: string,
      attrName: string,
      attrVal: string,
      contentVal: string
    ) => {
      let el = document.querySelector(selector)
      if (!el) {
        el = document.createElement("meta")
        el.setAttribute(attrName, attrVal)
        document.head.appendChild(el)
      }
      el.setAttribute("content", contentVal)
    }

    const setLink = (rel: string, href: string) => {
      let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null
      if (!el) {
        el = document.createElement("link")
        el.setAttribute("rel", rel)
        document.head.appendChild(el)
      }
      el.setAttribute("href", href)
    }

    // Standard Meta Description
    setMeta('meta[name="description"]', "name", "description", description)

    // Canonical Link
    setLink("canonical", currentUrl)

    // OpenGraph Tags
    setMeta('meta[property="og:title"]', "property", "og:title", title)
    setMeta('meta[property="og:description"]', "property", "og:description", description)
    setMeta('meta[property="og:image"]', "property", "og:image", image)
    setMeta('meta[property="og:url"]', "property", "og:url", currentUrl)
    setMeta('meta[property="og:type"]', "property", "og:type", type)
    setMeta('meta[property="og:site_name"]', "property", "og:site_name", siteName)

    // Twitter Card Tags
    setMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image")
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", title)
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", description)
    setMeta('meta[name="twitter:image"]', "name", "twitter:image", image)

    // Article Specific Metadata
    if (type === "article") {
      if (props.publishedAt) {
        setMeta('meta[property="article:published_time"]', "property", "article:published_time", props.publishedAt)
      }
      if (props.author) {
        setMeta('meta[property="article:author"]', "property", "article:author", props.author)
      }
    }
  })

  return null
}
