import { Match, Switch, createMemo } from "solid-js"
import { matchRoute, useRouter } from "@repo/libs"
import { EducationFormPage } from "../education/create.tsx"
import { EducationListPage } from "../education/index.tsx"
import { ExperienceFormPage } from "../experiences/create.tsx"
import { ExperiencesListPage } from "../experiences/index.tsx"
import { ProjectFormPage } from "../projects/create.tsx"
import { ProjectsListPage } from "../projects/index.tsx"
import { SkillsPage } from "../skills/index.tsx"
import { ProfileAboutPage } from "./about.tsx"
import { ProfileProvider } from "./context.tsx"
import { ProfileLayout } from "./ProfileLayout.tsx"
import { isProfilePath, resolveProfileTab } from "./paths.ts"

const PROFILE_BASE = {
  experience: "/profile/experience",
  education: "/profile/education",
  projects: "/profile/projects",
} as const

export function ProfileSection() {
  const router = useRouter()
  const pathname = createMemo(() => router.pathname())

  const tab = createMemo(() =>
    isProfilePath(pathname()) ? resolveProfileTab(pathname()) : "about"
  )

  const experienceEditId = createMemo(
    () => matchRoute("/profile/experience/:id/edit", pathname())?.id ?? null
  )
  const educationEditId = createMemo(
    () => matchRoute("/profile/education/:id/edit", pathname())?.id ?? null
  )
  const experienceForm = createMemo(
    () =>
      pathname() === "/profile/experience/new" || Boolean(experienceEditId())
  )
  const educationForm = createMemo(
    () => pathname() === "/profile/education/new" || Boolean(educationEditId())
  )
  const projectEditId = createMemo(
    () => matchRoute("/profile/projects/:id/edit", pathname())?.id ?? null
  )
  const projectForm = createMemo(
    () => pathname() === "/profile/projects/new" || Boolean(projectEditId())
  )

  return (
    <ProfileProvider>
      <ProfileLayout>
        <Switch>
          <Match when={tab() === "about"}>
            <ProfileAboutPage />
          </Match>
          <Match when={tab() === "experience" && experienceForm()}>
            <ExperienceFormPage
              id={experienceEditId() ?? undefined}
              listHref={PROFILE_BASE.experience}
            />
          </Match>
          <Match when={tab() === "experience"}>
            <ExperiencesListPage embedded basePath={PROFILE_BASE.experience} />
          </Match>
          <Match when={tab() === "education" && educationForm()}>
            <EducationFormPage
              id={educationEditId() ?? undefined}
              listHref={PROFILE_BASE.education}
            />
          </Match>
          <Match when={tab() === "education"}>
            <EducationListPage embedded basePath={PROFILE_BASE.education} />
          </Match>
          <Match when={tab() === "projects" && projectForm()}>
            <ProjectFormPage
              id={projectEditId() ?? undefined}
              listHref={PROFILE_BASE.projects}
            />
          </Match>
          <Match when={tab() === "projects"}>
            <ProjectsListPage embedded basePath={PROFILE_BASE.projects} />
          </Match>
          <Match when={tab() === "skills"}>
            <SkillsPage embedded />
          </Match>
        </Switch>
      </ProfileLayout>
    </ProfileProvider>
  )
}
