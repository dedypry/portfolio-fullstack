import { Match, Show, Switch, createEffect, createMemo } from "solid-js"
import { Link, RouterProvider, matchRoute, useRouter } from "@repo/libs"
import { AdminShell } from "./components/AdminShell.tsx"
import { AuthProvider, useAuth } from "./context/AuthContext.tsx"
import { BlogFormPage } from "./pages/blog_form/index.tsx"
import { BlogsListPage } from "./pages/blogs_list/index.tsx"
import { CommentsPage } from "./pages/comments/index.tsx"
import { DashboardPage } from "./pages/dashboard/index.tsx"
import { EducationFormPage } from "./pages/education_form/index.tsx"
import { EducationListPage } from "./pages/education_list/index.tsx"
import { ExperienceFormPage } from "./pages/experience_form/index.tsx"
import { ExperiencesListPage } from "./pages/experiences_list/index.tsx"
import { LoginPage } from "./pages/login/index.tsx"
import { MessagesPage } from "./pages/messages/index.tsx"
import { ProfilePage } from "./pages/profile/index.tsx"
import { ProjectFormPage } from "./pages/project_form/index.tsx"
import { ProjectsListPage } from "./pages/projects_list/index.tsx"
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
          <div class="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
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
                  <Link href="/" class="admin-btn-primary mt-4">
                    Back to Dashboard
                  </Link>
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
        <AdminRoutes />
      </RouterProvider>
    </AuthProvider>
  )
}
