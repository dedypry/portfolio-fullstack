import * as i18n from "@solid-primitives/i18n"
import type { Dictionary } from "./id.ts"

export const enDict: Dictionary = {
  common: {
    appName: "Client Apps",
    language: "Language",
    switchLanguage: "Switch Language",
    greeting: i18n.template<{ name: string }>("Hello, {{ name }}!"),
    today: "Today's date",
    apiEndpoint: "API Base URL",
    ready: "Ready to use",
  },
  frontend: {
    badge: "Frontend App",
    title: "Landing & Client Portal",
    description:
      "Built with Solid 2.0, Vite, SolidUI, and centralized multi-language support.",
    actionPrimary: "Explore Features",
    actionSecondary: "Documentation",
    cardTitle: "Workspace Status",
    cardDescription:
      "All packages are linked in a monorepo with a single root node_modules.",
  },
  admin: {
    badge: "Admin Panel",
    title: "Administration Dashboard",
    description:
      "Manage content, Axios API configuration, and translations from one monorepo.",
    actionPrimary: "Create Entry",
    actionSecondary: "Refresh Status",
    cardTitle: "Operational Summary",
    cardDescription:
      "Example currency/date format utilities and shared HTTP client.",
    revenueLabel: "Estimated Revenue",
  },
}
