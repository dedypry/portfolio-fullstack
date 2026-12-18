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
        title={isId() ? "Kebijakan Privasi Lengkap · Dedy Pry" : "Comprehensive Privacy Policy · Dedy Pry"}
        description={
          isId()
            ? "Kebijakan privasi resmi, perlindungan data pengguna, dan kepatuhan Google API Limited Use Policy untuk dedypry.site."
            : "Official privacy policy, user data protection, and Google API Limited Use Disclosure for dedypry.site."
        }
      />
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <main class="container-x min-h-screen pt-28 pb-20 text-slate-200">
        <div class="mx-auto max-w-4xl space-y-8 rounded-3xl border border-white/10 bg-slate-900/80 p-6 md:p-12 backdrop-blur-2xl shadow-2xl">
          <header class="border-b border-white/10 pb-6">
            <h1 class="font-display text-3xl font-extrabold tracking-tight text-white md:text-4xl">
              {isId() ? "Kebijakan Privasi Resmi (Official Privacy Policy)" : "Official Privacy Policy"}
            </h1>
            <p class="mt-2 text-xs font-mono text-cyan-400">
              {isId() ? "Tanggal Efektif: 18 Desember 2026" : "Effective Date: December 18, 2026"}
            </p>
          </header>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">1. Pendahuluan (Introduction & Scope)</h2>
            <p>
              Kebijakan Privasi ini mengatur tata cara pengumpulan, penggunaan, penyimpanan, dan perlindungan informasi pribadi pada situs web <strong>https://dedypry.site</strong> dan aplikasi pendukungnya, termasuk aplikasi otomatisasi video <strong>Clip Hunter</strong>. Dengan mengakses dan menggunakan layanan kami, Anda menyetujui praktik data yang dijelaskan dalam kebijakan ini.
            </p>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">2. Informasi yang Kami Kumpulkan (Data Collection)</h2>
            <p>Kami mengumpulkan data untuk memberikan layanan yang aman, responsif, dan fungsional kepada pengguna:</p>
            <ul class="list-disc space-y-2 pl-6 text-slate-300">
              <li>
                <strong>Informasi yang Anda Berikan Secara Langsung:</strong> Nama, alamat email, nomor telepon, dan isi pesan saat Anda mengisi formulir kontak atau berinteraksi dengan layanan kami.
              </li>
              <li>
                <strong>Data Game & Aktivitas Real-Time:</strong> Nama tampilan pemain (display name), ID unik perangkat, status papan catur (FEN), dan perolehan skor pertandingan real-time yang dikelola via Firebase Realtime Database.
              </li>
              <li>
                <strong>Data Penggunaan Google / YouTube API:</strong> Saat Anda menghubungkan akun Google Anda untuk fitur otorisasi upload YouTube Shorts (Clip Hunter), kami mengunduh token otorisasi OAuth 2.0 minimum (refresh token) yang disimpan secara terbatas dan terenkripsi di server kami.
              </li>
            </ul>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">3. Pengungkapan Kepatuhan Google API (Google API Limited Use Disclosure)</h2>
            <div class="rounded-2xl border border-cyan-400/40 bg-cyan-400/10 p-6 text-cyan-100 font-medium space-y-3">
              <p class="font-bold text-white text-base">Google API Services User Data Policy Statement:</p>
              <p class="text-xs leading-relaxed text-slate-200">
                Penggunaan dan pengalihan informasi yang diterima oleh aplikasi <strong>dedypry.site (Clip Hunter)</strong> dari Google API ke aplikasi lain akan sepenuhnya mematuhi 
                <a 
                  href="https://developers.google.com/terms/api-services-user-data-policy" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  class="font-bold underline text-cyan-300 hover:text-white ml-1"
                >
                  Google API Services User Data Policy
                </a>, termasuk persyaratan <strong>Limited Use (Penggunaan Terbatas)</strong>.
              </p>
              <p class="text-xs leading-relaxed text-slate-200">
                <em>"Clip Hunter's use and transfer to any other app of information received from Google APIs will adhere to Google API Services User Data Policy, including the Limited Use requirements."</em>
              </p>
            </div>
            <ul class="list-disc space-y-2 pl-6 text-slate-300">
              <li>Kami <strong>TIDAK PERNAH</strong> menjual, menyewakan, membagikan, atau memperdagangkan data pengguna yang diperoleh melalui Google API kepada pihak ketiga mana pun.</li>
              <li>Data otorisasi Google API hanya digunakan secara khusus untuk memfasilitasi pengunggahan konten video/Shorts yang telah disetujui secara eksplisit oleh pemilik akun.</li>
              <li>Kami tidak menggunakan data Google API untuk keperluan periklanan, pemasaran, profil perilaku pengguna, atau pelatihan model AI/machine learning pihak ketiga.</li>
            </ul>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">4. Penyimpanan & Penghapusan Data (Data Retention & Deletion)</h2>
            <p>
              Kami menyimpan data pribadi pengguna hanya selama diperlukan untuk menjalankan fungsi layanan. Pengguna berhak meminta penghapusan penuh atas data pribadi atau token otorisasi mereka kapan saja.
            </p>
            <p>
              Untuk mengajukan permintaan penghapusan data (Data Deletion Request) atau mencabut otorisasi Google OAuth, Anda dapat mengirimkan email langsung ke 
              <a href="mailto:dedypry@gmail.com" class="font-bold text-cyan-400 underline ml-1">dedypry@gmail.com</a>. Permintaan akan diproses dalam waktu maksimal 1x24 jam.
            </p>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">5. Keamanan Informasi (Security Standards)</h2>
            <p>
              Kami menerapkan standar keamanan industri tinggi, termasuk enkripsi protokol HTTPS/TLS v1.3 untuk seluruh komunikasi jaringan, proteksi firewall server, serta pembatasan akses kredensial terenkripsi untuk mencegah kebocoran data.
            </p>
          </section>

          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">6. Kontak & Alamat Pengembang (Developer Contact)</h2>
            <div class="rounded-2xl border border-white/10 bg-white/[0.04] p-5 space-y-1 text-xs font-mono text-slate-300">
              <p><strong class="text-white">Developer:</strong> Dedy Priyatna (Dedy Pry)</p>
              <p><strong class="text-white">Website Official:</strong> https://dedypry.site</p>
              <p><strong class="text-white">Email Resmi:</strong> dedypry@gmail.com</p>
              <p><strong class="text-white">Lokasi:</strong> Jakarta, Indonesia</p>
            </div>
          </section>
        </div>
      </main>

      <Footer profile={props.portfolio?.profile} />
    </>
  )
}
