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

export const ArrowRightIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </Svg>
)

export const ArrowLeftIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </Svg>
)

export const ArrowUpIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="m18 15-6-6-6 6" />
  </Svg>
)

export const ArrowUpRightIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M7 7h10v10" />
    <path d="M7 17 17 7" />
  </Svg>
)

export const DownloadIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </Svg>
)

export const SunIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m6.34 17.66-1.41 1.41" />
    <path d="m19.07 4.93-1.41 1.41" />
  </Svg>
)

export const MoonIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </Svg>
)

export const MenuIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <line x1="4" x2="20" y1="12" y2="12" />
    <line x1="4" x2="20" y1="6" y2="6" />
    <line x1="4" x2="20" y1="18" y2="18" />
  </Svg>
)

export const CloseIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Svg>
)

export const CommandIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
  </Svg>
)

export const MailIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </Svg>
)

export const PhoneIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  </Svg>
)

export const MapPinIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </Svg>
)

export const SparklesIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
  </Svg>
)

export const MessageSquareIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </Svg>
)

export const HeartIcon = (props: IconProps & { filled?: boolean }) => (
  <svg
    width={props.size ?? 16}
    height={props.size ?? 16}
    viewBox="0 0 24 24"
    fill={props.filled ? "currentColor" : "none"}
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    class={props.class}
    aria-hidden="true"
  >
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
)

export const EyeIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
)

export const ShareIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />
    <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />
  </Svg>
)

export const SendIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="m22 2-7 20-4-9-9-4Z" />
    <path d="M22 2 11 13" />
  </Svg>
)

export const StopIcon = (props: IconProps) => {
  const s = () => props.size ?? 16
  return (
    <svg
      width={s()}
      height={s()}
      viewBox="0 0 24 24"
      fill="currentColor"
      class={props.class}
      aria-hidden="true"
    >
      <rect x="7" y="7" width="10" height="10" rx="1.5" />
    </svg>
  )
}

export const RotateCcwIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </Svg>
)

export const CheckIcon = (props: IconProps) => (
  <Svg size={props.size} class={props.class}>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
)
