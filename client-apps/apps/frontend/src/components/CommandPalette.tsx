import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
} from "solid-js"
import { useRouter, type PortfolioResponse } from "@repo/libs"
import { useTheme } from "../context/ThemeContext.tsx"
import { useFrontendI18n } from "../i18n/context.tsx"
import { generateCV } from "../utils/cvGenerator.ts"
import { CloseIcon } from "./Icons.tsx"

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  portfolio?: PortfolioResponse | null
}

interface CommandItem {
  id: string
  group: "navigation" | "actions" | "preferences"
  label: string
  run: () => void | Promise<void>
}

export function CommandPalette(props: CommandPaletteProps) {
  const { locale, toggleLocale, dict } = useFrontendI18n()
  const { toggleTheme } = useTheme()
  const router = useRouter()

  const [query, setQuery] = createSignal("")
  const [copied, setCopied] = createSignal(false)
  let inputRef: HTMLInputElement | undefined

  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        if (props.open) props.onClose()
      } else if (e.key === "Escape" && props.open) {
        props.onClose()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  })

  createEffect(
    () => props.open,
    (isOpen) => {
      if (isOpen) {
        setQuery("")
        requestAnimationFrame(() => inputRef?.focus())
      }
    }
  )

  const commands = createMemo<CommandItem[]>(() => {
    const d = dict()
    const email = props.portfolio?.profile.email ?? "dedypry@gmail.com"
    return [
      {
        id: "nav-about",
        group: "navigation",
        label: d.nav.about,
        run: () => router.navigate("/#about"),
      },
      {
        id: "nav-experience",
        group: "navigation",
        label: d.nav.experience,
        run: () => router.navigate("/#experience"),
      },
      {
        id: "nav-projects",
        group: "navigation",
        label: d.nav.projects,
        run: () => router.navigate("/#projects"),
      },
      {
        id: "nav-skills",
        group: "navigation",
        label: d.nav.skills,
        run: () => router.navigate("/#skills"),
      },
      {
        id: "nav-blog",
        group: "navigation",
        label: d.nav.blog,
        run: () => router.navigate("/blog"),
      },
      {
        id: "nav-contact",
        group: "navigation",
        label: d.contact.leaveMessage,
        run: () => router.navigate("/contact"),
      },
      {
        id: "act-cv",
        group: "actions",
        label: d.command.actions.downloadCv,
        run: () => generateCV(locale(), props.portfolio),
      },
      {
        id: "act-email",
        group: "actions",
        label: copied()
          ? d.command.actions.emailCopied
          : d.command.actions.copyEmail,
        run: async () => {
          await navigator.clipboard?.writeText(email)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        },
      },
      {
        id: "pref-theme",
        group: "preferences",
        label: d.command.actions.toggleTheme,
        run: () => toggleTheme(),
      },
      {
        id: "pref-lang",
        group: "preferences",
        label: d.command.actions.switchLanguage,
        run: () => toggleLocale(),
      },
    ]
  })

  const filtered = createMemo(() => {
    const q = query().trim().toLowerCase()
    if (!q) return commands()
    return commands().filter((item) => item.label.toLowerCase().includes(q))
  })

  const execute = (item: CommandItem) => {
    void item.run()
    props.onClose()
  }

  return (
    <Show when={props.open}>
      <div
        class="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-24 backdrop-blur-sm"
        onClick={(e) => {
          if (e.target === e.currentTarget) props.onClose()
        }}
      >
        <div class="bg-ink-900 w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 shadow-2xl">
          <div class="flex items-center gap-3 border-b border-white/10 px-4 py-3">
            <input
              ref={(el) => {
                inputRef = el
              }}
              type="text"
              value={query()}
              onInput={(e) => setQuery(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filtered().length > 0) {
                  execute(filtered()[0]!)
                }
              }}
              placeholder={dict().command.placeholder}
              class="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/40"
            />
            <button
              type="button"
              onClick={() => props.onClose()}
              class="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
            >
              <CloseIcon size={16} />
            </button>
          </div>

          <div class="max-h-80 overflow-y-auto p-2">
            <For each={filtered()}>
              {(item) => (
                <button
                  type="button"
                  onClick={() => execute(item)}
                  class="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
                >
                  <span>{item.label}</span>
                  <span class="font-mono text-[10px] tracking-wider text-white/40 uppercase">
                    {dict().command.groups[item.group]}
                  </span>
                </button>
              )}
            </For>
          </div>

          <div class="border-t border-white/10 px-4 py-2 text-[11px] text-white/45">
            {dict().command.hint}
          </div>
        </div>
      </div>
    </Show>
  )
}
