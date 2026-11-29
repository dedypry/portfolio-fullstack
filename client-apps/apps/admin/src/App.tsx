import { Match, Show, Switch, createEffect, createMemo } from "solid-js"
import { RouterProvider, matchRoute, useRouter } from "@repo/libs"
import { Skeleton, Toaster } from "@repo/ui"
import { LinkButton } from "./components/AdminUi.tsx"
import { AdminShell } from "./components/AdminShell.tsx"
import { AuthProvider, useAuth } from "./context/AuthContext.tsx"
import { BlogCategoriesPage } from "./pages/blogs/categories/index.tsx"
import { BlogFormPage } from "./pages/blogs/create.tsx"
import { BlogsListPage } from "./pages/blogs/index.tsx"
import { CommentsPage } from "./pages/comments/index.tsx"
import { DashboardPage } from "./pages/dashboard/index.tsx"
import { LoginPage } from "./pages/login/index.tsx"
import { MessagesPage } from "./pages/messages/index.tsx"
import { NewsletterPage } from "./pages/newsletter/index.tsx"
import { ProfilePage } from "./pages/profile/index.tsx"
import { isProfilePath } from "./pages/profile/paths.ts"
import { SettingsPage } from "./pages/settings/index.tsx"

function AdminRoutes() {
  const { user, loading } = useAuth()
  const router = useRouter()

  const pathname = createMemo(() => router.pathname())
  const isLogin = createMemo(() => pathname() === "/login")

  createEffect(
    () => [loading(), user(), isLogin()] as const,
    ([isLoading, currentUser, onLogin]) => {
      if (isLoading) return
      if (!currentUser && !onLogin) {
        router.navigate("/login", { replace: true })
      } else if (currentUser && onLogin) {
        router.navigate("/", { replace: true })
      }
    }
  )

  createEffect(
    () => pathname(),
    (path) => {
      const redirects: Record<string, string> = {
        "/experiences": "/profile/experience",
        "/experiences/new": "/profile/experience/new",
        "/education": "/profile/education",
        "/education/new": "/profile/education/new",
        "/skills": "/profile/skills",
        "/projects": "/profile/projects",
        "/projects/new": "/profile/projects/new",
        "/profile/about": "/profile",
      }
      if (redirects[path]) {
        router.navigate(redirects[path], { replace: true })
        return
      }
      const legacyExp = matchRoute("/experiences/:id/edit", path)
      if (legacyExp?.id) {
        router.navigate(`/profile/experience/${legacyExp.id}/edit`, {
          replace: true,
        })
        return
      }
      const legacyEdu = matchRoute("/education/:id/edit", path)
      if (legacyEdu?.id) {
        router.navigate(`/profile/education/${legacyEdu.id}/edit`, {
          replace: true,
        })
        return
      }
      const legacyProj = matchRoute("/projects/:id/edit", path)
      if (legacyProj?.id) {
        router.navigate(`/profile/projects/${legacyProj.id}/edit`, {
          replace: true,
        })
      }
    }
  )

  const blogEditId = createMemo(
    () => matchRoute("/blogs/:id/edit", pathname())?.id ?? null
  )

  const onProfile = createMemo(() => isProfilePath(pathname()))

  return (
    <Show
      when={!loading()}
      fallback={
        <div class="flex min-h-screen items-center justify-center bg-slate-950">
          <Skeleton class="h-8 w-8 rounded-full" />
        </div>
      }
    >
      <Show when={!isLogin()} fallback={<LoginPage />}>
        <Show when={user()}>
          <AdminShell>
            <Switch
              fallback={
                <div class="rounded-2xl border border-white/10 bg-white/5 p-8 text-center">
                  <h1 class="text-2xl font-bold text-white">404</h1>
                  <p class="mt-2 text-sm text-slate-400">Page not found.</p>
                  <LinkButton href="/" variant="gradient" class="mt-4">
                    Back to Dashboard
                  </LinkButton>
                </div>
              }
            >
              <Match when={pathname() === "/"}>
                <DashboardPage />
              </Match>
              <Match when={pathname() === "/messages"}>
                <MessagesPage />
              </Match>
              <Match when={pathname() === "/newsletter"}>
                <NewsletterPage />
              </Match>
              <Match when={pathname() === "/comments"}>
                <CommentsPage />
              </Match>
              <Match when={pathname() === "/blogs"}>
                <BlogsListPage />
              </Match>
              <Match when={pathname() === "/blogs/categories"}>
                <BlogCategoriesPage />
              </Match>
              <Match when={pathname() === "/blogs/new"}>
                <BlogFormPage />
              </Match>
              <Match when={blogEditId()}>
                {(id) => <BlogFormPage id={id()} />}
              </Match>
              <Match when={onProfile()}>
                <ProfilePage />
              </Match>
              <Match when={pathname() === "/settings"}>
                <SettingsPage />
              </Match>
            </Switch>
          </AdminShell>
        </Show>
      </Show>
    </Show>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider>
        <Toaster />
        <AdminRoutes />
      </RouterProvider>
    </AuthProvider>
  )
}
