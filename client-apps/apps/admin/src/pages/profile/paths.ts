export type ProfileTab =
  "about" | "experience" | "education" | "projects" | "skills"

export const PROFILE_NAV: {
  id: ProfileTab
  label: string
  href: string
}[] = [
  { id: "about", label: "About", href: "/profile" },
  { id: "experience", label: "Experience", href: "/profile/experience" },
  { id: "education", label: "Education", href: "/profile/education" },
  { id: "projects", label: "Projects", href: "/profile/projects" },
  { id: "skills", label: "Skills", href: "/profile/skills" },
]

export function isProfilePath(pathname: string): boolean {
  return pathname === "/profile" || pathname.startsWith("/profile/")
}

export function resolveProfileTab(pathname: string): ProfileTab {
  if (pathname.startsWith("/profile/experience")) return "experience"
  if (pathname.startsWith("/profile/education")) return "education"
  if (pathname.startsWith("/profile/projects")) return "projects"
  if (pathname.startsWith("/profile/skills")) return "skills"
  return "about"
}

export function profileTabIsActive(tab: ProfileTab, pathname: string): boolean {
  return resolveProfileTab(pathname) === tab
}
