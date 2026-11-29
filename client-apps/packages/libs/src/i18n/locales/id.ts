import * as i18n from "@solid-primitives/i18n"

export const idDict = {
  common: {
    appName: "Client Apps",
    language: "Bahasa",
    switchLanguage: "Ganti Bahasa",
    greeting: i18n.template<{ name: string }>("Halo, {{ name }}!"),
    today: "Tanggal hari ini",
    apiEndpoint: "Base URL API",
    ready: "Siap digunakan",
  },
  frontend: {
    badge: "Aplikasi Frontend",
    title: "Landing & Client Portal",
    description:
      "Dibangun dengan Solid 2.0, Vite, SolidUI, dan dukungan multibahasa terpusat.",
    actionPrimary: "Jelajahi Fitur",
    actionSecondary: "Dokumentasi",
    cardTitle: "Status Workspace",
    cardDescription:
      "Semua paket terhubung dalam satu monorepo dengan satu node_modules.",
  },
  admin: {
    badge: "Panel Admin",
    title: "Dashboard Administrasi",
    description:
      "Kelola konten, konfigurasi API Axios, dan terjemahan dari satu monorepo.",
    actionPrimary: "Buat Data Baru",
    actionSecondary: "Refresh Status",
    cardTitle: "Ringkasan Operasional",
    cardDescription:
      "Contoh utilitas format mata uang, tanggal, dan HTTP client.",
    revenueLabel: "Estimasi Pendapatan",
  },
}

export type Dictionary = typeof idDict
