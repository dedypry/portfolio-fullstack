import { createMemo } from "solid-js"
import type { PortfolioResponse } from "@repo/libs"
import { Navigation } from "../../components/Navigation.tsx"
import { Footer } from "../../components/Footer.tsx"
import { MetaSEO } from "../../components/MetaSEO.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"

interface PolicyPageProps {
  portfolio: PortfolioResponse | null
  onOpenCommand: () => void
}

export function PrivacyPolicyPage(props: PolicyPageProps) {
  const { locale } = useFrontendI18n()

  const isId = createMemo(() => locale() === "id")

  return (
    <>
      <MetaSEO
        title={isId() ? "Kebijakan Privasi · Dedy Pry" : "Privacy Policy · Dedy Pry"}
        description={
          isId()
            ? "Kebijakan privasi dan perlindungan data pengguna platform dedypry.site."
            : "Privacy policy and user data protection details for dedypry.site."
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
              {isId() ? "Kebijakan Privasi (Privacy Policy)" : "Privacy Policy"}
            </h1>
            <p class="mt-2 text-xs font-mono text-cyan-400">
              {isId() ? "Terakhir Diperbarui: 18 Desember 2026" : "Last Updated: December 18, 2026"}
            </p>
          </header>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-lg font-bold text-white">1. Pendahuluan / Overview</h2>
            <p>
              {isId()
                ? "Selamat datang di dedypry.site. Kami berkomitmen penuh untuk melindungi privasi dan keamanan data pribadi pengguna kami. Kebijakan Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, menyimpan, dan melindungi informasi Anda saat menggunakan situs web, aplikasi game, dan layanan otorisasi API kami."
                : "Welcome to dedypry.site. We are fully committed to protecting your privacy and personal data. This Privacy Policy outlines how we collect, use, store, and safeguard your information when using our website, arcade games, and API services."}
            </p>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-lg font-bold text-white">2. Informasi yang Kami Kumpulkan / Data We Collect</h2>
            <ul class="list-disc space-y-2 pl-5 text-slate-300">
              <li>
                <strong>Data Kontak & Form Kontak:</strong> Nama, alamat email, dan isi pesan yang Anda kirimkan melalui formulir kontak.
              </li>
              <li>
                <strong>Data Game & Skor Multiplayer:</strong> Nama tampilan (display name), ID pemain acak, FEN papan catur, serta skor game real-time yang tersimpan via Firebase Realtime Database.
              </li>
              <li>
                <strong>Kredensial & Integrasi Layanan Pihak Ketiga (OAuth 2.0):</strong> Saat mengintegrasikan layanan Google / YouTube API, kami hanya meminta izin otorisasi minimum yang diperlukan untuk mengunggah konten video klip yang disetujui pengguna. Kami tidak menjual, mendistribusikan, atau menyalahgunakan token OAuth pengguna.
              </li>
            </ul>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-lg font-bold text-white">3. Penggunaan Informasi / How We Use Information</h2>
            <p>
              {isId()
                ? "Informasi yang dikumpulkan digunakan semata-mata untuk:"
                : "Information collected is strictly used to:"}
            </p>
            <ul class="list-disc space-y-1 pl-5 text-slate-300">
              <li>{isId() ? "Menyediakan layanan portfolio interaktif dan fitur multiplayer real-time." : "Provide interactive portfolio services and real-time multiplayer features."}</li>
              <li>{isId() ? "Merespons pertanyaan atau permintaan kerja sama yang dikirim via formulir kontak." : "Respond to inquiries sent via contact forms."}</li>
              <li>{isId() ? "Menjalankan otomatisasi upload konten yang diizinkan oleh pengguna via OAuth API resmi." : "Execute user-authorized content upload workflows via official OAuth APIs."}</li>
            </ul>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-lg font-bold text-white">4. Keamanan Data / Data Security</h2>
            <p>
              {isId()
                ? "Kami menerapkan standar enkripsi HTTPS/TLS terkini, kontrol akses terenkripsi, serta enkripsi SSL/TLS pada seluruh transmisi data API dan database untuk mencegah akses tanpa izin."
                : "We enforce modern HTTPS/TLS encryption standards and secure data controls across all API transmissions and databases to prevent unauthorized access."}
            </p>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-lg font-bold text-white">5. Kontak Kami / Contact Us</h2>
            <p>
              {isId()
                ? "Jika Anda memiliki pertanyaan seputar Kebijakan Privasi ini, silakan hubungi kami via email di:"
                : "If you have any questions regarding this Privacy Policy, please contact us at:"}{" "}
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
