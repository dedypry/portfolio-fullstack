import { Match, Show, Switch, createEffect, createMemo } from "solid-js"
import { RouterProvider, matchRoute, useRouter } from "@repo/libs"
import { Skeleton, Toaster } from "@repo/ui"
import { LinkButton } from "./components/AdminUi.tsx"
import { AdminShell } from "./components/AdminShell.tsx"
import { AuthProvider, useAuth } from "./context/AuthContext.tsx"
import { BlogFormPage } from "./pages/blogs/create.tsx"
import { BlogsListPage } from "./pages/blogs/index.tsx"
import { CommentsPage } from "./pages/comments/index.tsx"
import { DashboardPage } from "./pages/dashboard/index.tsx"
import { EducationFormPage } from "./pages/education/create.tsx"
import { EducationListPage } from "./pages/education/index.tsx"
import { ExperienceFormPage } from "./pages/experiences/create.tsx"
import { ExperiencesListPage } from "./pages/experiences/index.tsx"
import { LoginPage } from "./pages/login/index.tsx"
import { MessagesPage } from "./pages/messages/index.tsx"
import { ProfilePage } from "./pages/profile/index.tsx"
import { ProjectFormPage } from "./pages/projects/create.tsx"
import { ProjectsListPage } from "./pages/projects/index.tsx"
import { SettingsPage } from "./pages/settings/index.tsx"
import { SkillsPage } from "./pages/skills/index.tsx"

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

  const blogEditId = createMemo(
    () => matchRoute("/blogs/:id/edit", pathname())?.id ?? null
  )
  const projectEditId = createMemo(
    () => matchRoute("/projects/:id/edit", pathname())?.id ?? null
  )
  const expEditId = createMemo(
    () => matchRoute("/experiences/:id/edit", pathname())?.id ?? null
  )
  const eduEditId = createMemo(
    () => matchRoute("/education/:id/edit", pathname())?.id ?? null
  )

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
              <Match when={pathname() === "/comments"}>
                <CommentsPage />
              </Match>
              <Match when={pathname() === "/blogs"}>
                <BlogsListPage />
              </Match>
              <Match when={pathname() === "/blogs/new"}>
                <BlogFormPage />
              </Match>
              <Match when={blogEditId()}>
                {(id) => <BlogFormPage id={id()} />}
              </Match>
              <Match when={pathname() === "/projects"}>
                <ProjectsListPage />
              </Match>
              <Match when={pathname() === "/projects/new"}>
                <ProjectFormPage />
              </Match>
              <Match when={projectEditId()}>
                {(id) => <ProjectFormPage id={id()} />}
              </Match>
              <Match when={pathname() === "/profile"}>
                <ProfilePage />
              </Match>
              <Match when={pathname() === "/settings"}>
                <SettingsPage />
              </Match>
              <Match when={pathname() === "/experiences"}>
                <ExperiencesListPage />
              </Match>
              <Match when={pathname() === "/experiences/new"}>
                <ExperienceFormPage />
              </Match>
              <Match when={expEditId()}>
                {(id) => <ExperienceFormPage id={id()} />}
              </Match>
              <Match when={pathname() === "/education"}>
                <EducationListPage />
              </Match>
              <Match when={pathname() === "/education/new"}>
                <EducationFormPage />
              </Match>
              <Match when={eduEditId()}>
                {(id) => <EducationFormPage id={id()} />}
              </Match>
              <Match when={pathname() === "/skills"}>
                <SkillsPage />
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
