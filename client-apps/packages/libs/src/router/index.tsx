import type { ComponentProps, JSX } from "@solidjs/web"
import {
  createContext,
  createMemo,
  createSignal,
  omit,
  onSettled,
  useContext,
  type Accessor,
  type ParentComponent,
} from "solid-js"

export interface RouterLocation {
  pathname: string
  search: string
  hash: string
}

export interface NavigateOptions {
  replace?: boolean
  scroll?: boolean
}

export interface RouterContextValue {
  location: Accessor<RouterLocation>
  pathname: Accessor<string>
  search: Accessor<string>
  hash: Accessor<string>
  searchParams: Accessor<URLSearchParams>
  navigate: (to: string, options?: NavigateOptions) => void
}

export const RouterContext = createContext<RouterContextValue>()

function readLocation(): RouterLocation {
  if (typeof window === "undefined") {
    return { pathname: "/", search: "", hash: "" }
  }
  return {
    pathname: window.location.pathname || "/",
    search: window.location.search || "",
    hash: window.location.hash || "",
  }
}

export function matchRoute(
  pattern: string,
  pathname: string
): Record<string, string> | null {
  const cleanPattern = pattern === "/" ? "/" : pattern.replace(/\/+$/, "")
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "")

  if (cleanPattern === cleanPath) return {}

  const patternParts = cleanPattern.split("/").filter(Boolean)
  const pathParts = cleanPath.split("/").filter(Boolean)

  if (patternParts.length !== pathParts.length) return null

  const params: Record<string, string> = {}
  for (let i = 0; i < patternParts.length; i += 1) {
    const pPart = patternParts[i]!
    const vPart = pathParts[i]!
    if (pPart.startsWith(":")) {
      params[pPart.slice(1)] = decodeURIComponent(vPart)
    } else if (pPart !== vPart) {
      return null
    }
  }
  return params
}

export const RouterProvider: ParentComponent = (props) => {
  const [location, setLocation] = createSignal<RouterLocation>(readLocation())

  const pathname = createMemo(() => location().pathname)
  const search = createMemo(() => location().search)
  const hash = createMemo(() => location().hash)
  const searchParams = createMemo(() => new URLSearchParams(location().search))

  onSettled(() => {
    const handlePop = () => {
      setLocation(readLocation())
    }
    window.addEventListener("popstate", handlePop)
    return () => {
      window.removeEventListener("popstate", handlePop)
    }
  })

  const navigate = (to: string, options: NavigateOptions = {}) => {
    if (typeof window === "undefined") return
    const url = new URL(to, window.location.origin)
    const nextHref = `${url.pathname}${url.search}${url.hash}`
    const prevPath = window.location.pathname

    if (options.replace) {
      window.history.replaceState(null, "", nextHref)
    } else {
      window.history.pushState(null, "", nextHref)
    }

    setLocation(readLocation())

    if (options.scroll === false) return

    if (url.hash) {
      const targetId = url.hash.slice(1)
      requestAnimationFrame(() => {
        const el = document.getElementById(targetId)
        if (el) {
          el.scrollIntoView({ behavior: "smooth" })
        }
      })
    } else if (url.pathname !== prevPath) {
      window.scrollTo({ top: 0, behavior: "auto" })
    }
  }

  return (
    <RouterContext
      value={{
        location,
        pathname,
        search,
        hash,
        searchParams,
        navigate,
      }}
    >
      {props.children}
    </RouterContext>
  )
}

export function useRouter(): RouterContextValue {
  return useContext(RouterContext)
}

export interface LinkProps extends ComponentProps<"a"> {
  href: string
  replace?: boolean
  scroll?: boolean
}

export const Link: ParentComponent<LinkProps> = (props) => {
  const router = useRouter()
  const rest = omit(props, "href", "replace", "scroll", "onClick", "children")

  const handleClick: JSX.EventHandler<HTMLAnchorElement, MouseEvent> = (e) => {
    if (typeof props.onClick === "function") {
      props.onClick(e)
    }
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      props.target === "_blank" ||
      /^https?:\/\//i.test(props.href) ||
      props.href.startsWith("mailto:") ||
      props.href.startsWith("tel:")
    ) {
      return
    }
    e.preventDefault()
    router.navigate(props.href, {
      replace: props.replace,
      scroll: props.scroll,
    })
  }

  return (
    <a href={props.href} onClick={handleClick} {...rest}>
      {props.children}
    </a>
  )
}
