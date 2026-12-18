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

          {/* Section 2: Data Collection */}
          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">2. Informasi & Data Google Pengguna yang Diakses (Google User Data Access)</h2>
            <p>
              Aplikasi kami (<strong>Clip Hunter / dedypry.site</strong>) mengakses data pengguna Google secara terbatas berdasarkan izin (scopes) yang diberikan oleh pengguna:
            </p>
            <ul class="list-disc space-y-2 pl-6 text-slate-300">
              <li>
                <strong>Cakupan Data Google yang Diakses:</strong> Kami mengakses izin pengunggahan video channel YouTube pengguna via YouTube Data API v3 (Scope: <code>https://www.googleapis.com/auth/youtube.upload</code>, <code>https://www.googleapis.com/auth/youtube</code>, dan <code>https://www.googleapis.com/auth/youtube.force-ssl</code>) serta informasi profil dasar Google.
              </li>
              <li>
                <strong>Data Kontak & Formulir:</strong> Nama, alamat email, dan isi pesan yang Anda kirimkan secara sukarela melalui formulir kontak.
              </li>
              <li>
                <strong>Data Aktivitas Game:</strong> Nama tampilan (display name), ID unik sesi game, dan perolehan skor pertandingan catur 2D/3D yang dikelola via Firebase Realtime Database.
              </li>
            </ul>
          </section>

          {/* Section 3: How Data is Used & AI Prohibition */}
          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">3. Cara Penggunaan Data Google Pengguna (How We Use Google User Data)</h2>
            <p>
              Aplikasi kami menggunakan data pengguna Google <strong>hanya untuk menyediakan dan meningkatkan fitur utama yang berhadapan langsung dengan pengguna (user-facing features)</strong>, khususnya untuk mengunggah klip video (YouTube Shorts) yang dipilih oleh pengguna ke channel YouTube pengguna sesuai tindakan eksplisit pengguna.
            </p>
            <div class="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-5 text-amber-200 font-medium space-y-2">
              <p class="font-bold text-white text-base">Pernyataan Larangan Pelatihan AI / ML (AI/ML Model Training Prohibition):</p>
              <p class="text-xs leading-relaxed text-slate-200">
                Kami secara tegas menyatakan bahwa data pengguna Google dan Google Workspace API <strong>TIDAK PERNAH digunakan untuk mengembangkan, meningkatkan, atau melatih model Kecerdasan Buatan (AI) atau Machine Learning (ML) yang tidak dipersonalisasi.</strong>
              </p>
              <p class="text-xs leading-relaxed text-slate-300 italic">
                "We explicitly affirm that Google user data and Google Workspace APIs are not used to develop, improve, or train non-personalized AI and/or ML models."
              </p>
            </div>
          </section>

          {/* Section 4: Data Sharing & Third-Party Restrictions */}
          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">4. Pengungkapan & Larangan Membagikan Data ke Pihak Ketiga (Data Sharing & Transfers)</h2>
            <p>
              Kami tidak memindahkan, membagikan, menyewakan, atau mengungkapkan data pengguna Anda kepada pihak ketiga untuk tujuan apa pun di luar fungsi yang dijelaskan.
            </p>
            <div class="rounded-2xl border border-rose-400/40 bg-rose-400/10 p-5 text-rose-200 font-medium space-y-2">
              <p class="font-bold text-white text-base">Pernyataan Larangan Pihak Ketiga (Third-Party Transfer Disclaimer):</p>
              <p class="text-xs leading-relaxed text-slate-200">
                <em>"We do not transfer or disclose your information to third parties for purposes other than the ones explicitly provided."</em>
              </p>
            </div>
            <ul class="list-disc space-y-2 pl-6 text-slate-300">
              <li>Kami <strong>TIDAK PERNAH</strong> menjual atau membagikan data pengguna Google kepada broker data, reseller informasi, lembaga pemeringkat kredit, atau penyedia pinjaman.</li>
              <li>Kami <strong>TIDAK PERNAH</strong> menggunakan data pengguna Google untuk periklanan bertarget (targeted advertising), iklan yang dipersonalisasi (personalized ads), retargeting, atau iklan berbasis minat.</li>
            </ul>
          </section>

          {/* Section 5: Google API Limited Use Disclosure */}
          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">5. Pengungkapan Kepatuhan Google API (Google API Limited Use Disclosure)</h2>
            <div class="rounded-2xl border border-cyan-400/40 bg-cyan-400/10 p-6 text-cyan-100 font-medium space-y-3">
              <p class="font-bold text-white text-base">Google API Services User Data Policy Compliance Statement:</p>
              <p class="text-xs leading-relaxed text-slate-200">
                Penggunaan dan pengalihan informasi yang diterima oleh aplikasi <strong>Clip Hunter / dedypry.site</strong> dari Google API ke aplikasi lain akan sepenuhnya mematuhi 
                <a 
                  href="https://developers.google.com/terms/api-services-user-data-policy" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  class="font-bold underline text-cyan-300 hover:text-white ml-1"
                >
                  Google API Services User Data Policy
                </a>, termasuk persyaratan <strong>Limited Use (Penggunaan Terbatas)</strong>.
              </p>
              <p class="text-xs font-mono leading-relaxed text-cyan-300">
                "Clip Hunter's use and transfer to any other app of information received from Google APIs will adhere to Google API Services User Data Policy, including the Limited Use requirements."
              </p>
            </div>
          </section>

          {/* Section 6: Data Security & Protection Mechanisms */}
          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">6. Keamanan Data & Mekanisme Perlindungan (Data Protection & Encryption)</h2>
            <p>
              Prosedur keamanan diterapkan secara ketat untuk melindungi kerahasiaan dan integritas data pengguna Anda:
            </p>
            <ul class="list-disc space-y-2 pl-6 text-slate-300">
              <li><em>"Security procedures are in place to protect the confidentiality of your data."</em></li>
              <li><em>"We use encryption (HTTPS/TLS v1.3 network protocol and encrypted server-side OAuth token storage) to protect your information."</em></li>
            </ul>
          </section>

          {/* Section 7: Data Retention & Deletion Policy */}
          <section class="space-y-4 text-sm leading-relaxed text-slate-300">
            <h2 class="text-xl font-bold text-white">7. Penyimpanan & Penghapusan Data (Data Retention & Deletion Policy)</h2>
            <p>
              Kami menyimpan token otorisasi Google OAuth hanya selama diperlukan untuk mengunggah konten video yang disetujui oleh pengguna. Pengguna dapat mencabut otorisasi Google OAuth kapan saja melalui 
              <a 
                href="https://myaccount.google.com/permissions" 
                target="_blank" 
                rel="noopener noreferrer" 
                class="font-bold text-cyan-400 underline ml-1"
              >
                Google Account Permissions Manager
              </a>.
            </p>
            <p>
              Untuk mengajukan permintaan penghapusan data pribadi (Data Deletion Request) secara menyeluruh dari server kami, Anda dapat mengirimkan email ke 
              <a href="mailto:dedypry@gmail.com" class="font-bold text-cyan-400 underline ml-1">dedypry@gmail.com</a>. Permintaan penghapusan akan diproses dalam waktu 1x24 jam.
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
