import type { JSX } from "@solidjs/web"

interface IconProps {
  size?: number
  class?: string
}

function Svg(props: IconProps & { children: JSX.Element }) {
  const s = () => props.size ?? 16
  return (
    <svg
      width={s()}
      height={s()}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class={props.class}
      aria-hidden="true"
    >
      {props.children}
    </svg>
  )
}

export const DashboardIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <rect width="7" height="9" x="3" y="3" rx="1" />
    <rect width="7" height="5" x="14" y="3" rx="1" />
    <rect width="7" height="9" x="14" y="12" rx="1" />
    <rect width="7" height="5" x="3" y="16" rx="1" />
  </Svg>
)

export const InboxIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
    <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
  </Svg>
)

export const NewsletterIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    <path d="M12 12v7" />
    <path d="M9 15h6" />
  </Svg>
)

export const CommentIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </Svg>
)

export const BlogIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </Svg>
)

export const CategoryIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 2H4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2Z" />
    <path d="M8 10h8" />
    <path d="M8 14h5" />
  </Svg>
)

export const ProjectIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
  </Svg>
)

export const UserIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </Svg>
)

export const BriefcaseIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <rect width="20" height="14" x="2" y="7" rx="2" />
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </Svg>
)

export const MapPinIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </Svg>
)

export const CalendarIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M8 2v4" />
    <path d="M16 2v4" />
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18" />
  </Svg>
)

export const GraduationIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </Svg>
)

export const SkillsIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="m16 18 6-6-6-6" />
    <path d="m8 6-6 6 6 6" />
  </Svg>
)

export const BellIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </Svg>
)

export const LogoutIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" x2="9" y1="12" y2="12" />
  </Svg>
)

export const PlusIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </Svg>
)

export const TrashIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
  </Svg>
)

export const ArrowRightIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </Svg>
)

export const EyeIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
)

export const EyeOffIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" x2="22" y1="2" y2="22" />
  </Svg>
)

export const SparklesIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
  </Svg>
)

export const PanelLeftCloseIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M9 3v18" />
    <path d="m16 15-3-3 3-3" />
  </Svg>
)

export const PencilIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    <path d="m15 5 4 4" />
  </Svg>
)

export const SettingsIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
)

export const PanelLeftOpenIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M9 3v18" />
    <path d="m13 9 3 3-3 3" />
  </Svg>
)

export function SpinnerIcon(props: IconProps) {
  const s = () => props.size ?? 12
  return (
    <span
      class={[
        "inline-block shrink-0 animate-spin rounded-full border border-current border-t-transparent",
        props.class,
      ]}
      style={{ width: `${s()}px`, height: `${s()}px` }}
      aria-hidden="true"
    />
  )
}
