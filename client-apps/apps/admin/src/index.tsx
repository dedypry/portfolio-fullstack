/* @refresh reload */
import { render } from "@solidjs/web"
import "@repo/ui/assets/styles/admin.css"
import App from "./App.tsx"

const root = document.getElementById("root")

render(() => <App />, root!)
