/* @refresh reload */
import { render } from "@solidjs/web"
import "aos/dist/aos.css"
import "@repo/ui/assets/styles/frontend.css"
import App from "./App.tsx"
import { initAos } from "./lib/aos.ts"

const root = document.getElementById("root")

initAos()
render(() => <App />, root!)
