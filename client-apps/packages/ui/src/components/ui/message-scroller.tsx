// Inline SVG icons from Lucide (https://lucide.dev), ISC License, Copyright (c) Lucide Icons and Contributors.
import type { ComponentProps, JSX } from "@solidjs/web"
import {
  ScrollArea as SdkScrollArea,
  ScrollAreaViewport as SdkScrollAreaViewport,
  ScrollAreaContent as SdkScrollAreaContent,
  ScrollAreaScrollToEnd as SdkScrollAreaScrollToEnd
} from "@ui-sdk/solid/scroll-area"
import { omit } from "solid-js"

import { cn } from "~/lib/utils"
import { Button } from "~/components/ui/button"

export { createScrollAreaController as createMessageScrollerController } from "@ui-sdk/solid/scroll-area"

type MessageScrollerShellProps = {
  class?: string
  children?: JSX.Element
}

export function MessageScroller(
  props: MessageScrollerShellProps & { stickToEnd?: boolean }
) {
  return (
    <SdkScrollArea
      stickToEnd={props.stickToEnd ?? true}
      class={cn(
        "relative min-h-0 min-w-0 overflow-hidden",
        props.class
      )}
    >
      {props.children}
    </SdkScrollArea>
  )
}

export function MessageScrollerViewport(props: MessageScrollerShellProps) {
  return (
    <SdkScrollAreaViewport
      class={cn(
        "size-full overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring",
        props.class
      )}
    >
      {props.children}
    </SdkScrollAreaViewport>
  )
}

export function MessageScrollerContent(
  props: MessageScrollerShellProps & {
    "aria-busy"?: "true" | "false"
  }
) {
  return (
    <SdkScrollAreaContent
      aria-busy={props["aria-busy"]}
      class={cn(
        "gap-6 flex min-w-0 flex-col",
        props.class
      )}
    >
      {props.children}
    </SdkScrollAreaContent>
  )
}

export function MessageScrollerItem(props: ComponentProps<"div">) {
  return (
    <div
      {...props}
      data-slot="message-scroller-item"
      class={cn("min-w-0", props.class)}
    />
  )
}

export function MessageScrollerButton(props: MessageScrollerShellProps) {
  const rest = omit(props, "class", "children")
  return (
    <SdkScrollAreaScrollToEnd
      aria-label="Scroll to end"
      render={(p) => <Button {...p} variant="outline" size="icon-sm" />}
      {...rest}
      class={cn(
        "absolute start-1/2 bottom-4 -translate-x-1/2 not-data-visible:pointer-events-none not-data-visible:opacity-0 rtl:translate-x-1/2",
        props.class
      )}
    >
      {props.children ?? (
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M12 5v14" />
          <path d="m19 12-7 7-7-7" />
        </svg>
      )}
    </SdkScrollAreaScrollToEnd>
  )
}