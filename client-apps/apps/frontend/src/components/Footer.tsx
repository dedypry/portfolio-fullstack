import { useFrontendI18n } from "../i18n/context.tsx"

interface FooterProps {
  name?: string
}

export function Footer(props: FooterProps) {
  const { dict } = useFrontendI18n()
  const year = new Date().getFullYear()

  return (
    <footer class="border-t border-white/10 py-7 sm:py-8" data-aos="fade-up">
      <div class="container-x flex flex-col items-center justify-between gap-4 text-center text-xs text-white/50 sm:flex-row sm:text-left">
        <div>
          © {year} {props.name ?? "Dedy Priyatna"}. {dict().footer.crafted}
        </div>
        <div>{dict().footer.location}</div>
      </div>
    </footer>
  )
}
