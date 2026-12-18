import { createMemo } from "solid-js"
import type { PortfolioResponse } from "@repo/libs"
import { Navigation } from "../../components/Navigation.tsx"
import { Footer } from "../../components/Footer.tsx"
import { MetaSEO } from "../../components/MetaSEO.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"

interface TermsPageProps {
  portfolio: PortfolioResponse | null
  onOpenCommand: () => void
}

export function TermsOfServicePage(props: TermsPageProps) {
  const { locale } = useFrontendI18n()

  const isId = createMemo(() => locale() === "id")

  return (
    <>
      <MetaSEO
        title={isId() ? "Syarat dan Ketentuan · Dedy Pry" : "Terms of Service · Dedy Pry"}
        description={
          isId()
            ? "Syarat dan ketentuan penggunaan layanan platform dedypry.site."
            : "Terms of Service and usage agreement for dedypry.site."
        }
      />
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <main class="container-x min-h-screen pt-28 pb-20 text-slate-200">
        <div class="mx-auto max-w-4xl space-y-8 rounded-3xl border border-white/10 bg-slate-900/60 p-6 md:p-10 backdrop-blur-xl shadow-2xl">
          <header class="border-b border-white/10 pb-6">
            <h1 class="font-display text-3xl font-extrabold tracking-tight text-white md:text-4xl">
              {isId() ? "Syarat dan Ketentuan (Terms of Service)" : "Terms of Service"}
            </h1>
            <p class="mt-2 text-xs font-mono text-cyan-400">
              {isId() ? "Terakhir Diperbarui: 18 Desember 2026" : "Last Updated: December 18, 2026"}
            </p>
          </header>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-lg font-bold text-white">1. Penerimaan Syarat / Acceptance of Terms</h2>
            <p>
              {isId()
                ? "Dengan mengakses dan menggunakan platform dedypry.site, Anda menyetujui untuk terikat oleh Syarat dan Ketentuan ini. Jika Anda tidak menyetujui bagian mana pun dari ketentuan ini, Anda dilarang menggunakan layanan kami."
                : "By accessing and using dedypry.site, you agree to be bound by these Terms of Service. If you do not agree to any portion of these terms, you may not access or use our services."}
            </p>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-lg font-bold text-white">2. Penggunaan Layanan & Etika / Acceptable Use</h2>
            <p>
              {isId()
                ? "Pengguna wajib menggunakan platform ini sesuai dengan etika dan hukum yang berlaku. Pengguna dilarang:"
                : "Users must use this platform in accordance with applicable laws and ethics. Users are prohibited from:"}
            </p>
            <ul class="list-disc space-y-1 pl-5 text-slate-300">
              <li>{isId() ? "Mengirimkan pesan spam, peretasan, atau aktivitas berbahaya melalui formulir publik." : "Sending spam, hacking attempts, or malicious activities via public forms."}</li>
              <li>{isId() ? "Menyalahgunakan fitur multiplayer game real-time untuk kecurangan atau mengganggu pengalaman pemain lain." : "Abusing real-time game features for cheating or disruption."}</li>
              <li>{isId() ? "Menggunakan API atau integrasi tanpa izin resmi." : "Using APIs or integrations without authorization."}</li>
            </ul>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-lg font-bold text-white">3. Hak Kekayaan Intelektual / Intellectual Property</h2>
            <p>
              {isId()
                ? "Seluruh hak cipta, merek dagang, desain, dan konten karya yang ditampilkan di dedypry.site adalah milik Dedy Priyatna atau pemegang lisensinya yang sah."
                : "All copyright, trademarks, design elements, and project materials displayed on dedypry.site belong to Dedy Priyatna or their respective rightful owners."}
            </p>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-lg font-bold text-white">4. Kontak & Pertanyaan / Contact</h2>
            <p>
              {isId()
                ? "Untuk informasi lebih lanjut mengenai syarat dan ketentuan ini, hubungi:"
                : "For questions concerning these Terms of Service, contact:"}{" "}
              <a href="mailto:dedypry@gmail.com" class="font-bold text-cyan-400 underline">
                dedypry@gmail.com
              </a>
            </p>
          </section>
        </div>
      </main>

      <Footer profile={props.portfolio?.profile} />
    </>
  )
}
