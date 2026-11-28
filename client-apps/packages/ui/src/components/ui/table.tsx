import type { ComponentProps } from "@solidjs/web"
import { omit } from "solid-js"
import { cn } from "../../lib/utils.ts"

export function Table(props: ComponentProps<"table"> & { class?: string }) {
  const others = omit(props, "class")
  return (
    <div class="relative w-full overflow-auto">
      <table
        class={cn("w-full caption-bottom text-sm", props.class)}
        {...others}
      />
    </div>
  )
}

export function TableHeader(
  props: ComponentProps<"thead"> & { class?: string }
) {
  const others = omit(props, "class")
  return (
    <thead
      class={cn("border-b border-white/10 [&_tr]:border-b", props.class)}
      {...others}
    />
  )
}

export function TableBody(props: ComponentProps<"tbody"> & { class?: string }) {
  const others = omit(props, "class")
  return (
    <tbody
      class={cn("[&_tr:last-child]:border-0", props.class)}
      {...others}
    />
  )
}

export function TableFooter(
  props: ComponentProps<"tfoot"> & { class?: string }
) {
  const others = omit(props, "class")
  return (
    <tfoot
      class={cn(
        "border-t border-white/10 bg-white/5 font-medium text-slate-200",
        props.class
      )}
      {...others}
    />
  )
}

export function TableRow(props: ComponentProps<"tr"> & { class?: string }) {
  const others = omit(props, "class")
  return (
    <tr
      class={cn(
        "border-b border-white/10 transition-colors hover:bg-white/[0.03]",
        props.class
      )}
      {...others}
    />
  )
}

export function TableHead(props: ComponentProps<"th"> & { class?: string }) {
  const others = omit(props, "class")
  return (
    <th
      class={cn(
        "h-10 px-3 text-left align-middle text-xs font-semibold tracking-wider text-slate-400 uppercase [&:has([role=checkbox])]:pr-0",
        props.class
      )}
      {...others}
    />
  )
}

export function TableCell(props: ComponentProps<"td"> & { class?: string }) {
  const others = omit(props, "class")
  return (
    <td
      class={cn(
        "p-3 align-middle text-slate-200 [&:has([role=checkbox])]:pr-0",
        props.class
      )}
      {...others}
    />
  )
}

export function TableCaption(
  props: ComponentProps<"caption"> & { class?: string }
) {
  const others = omit(props, "class")
  return (
    <caption
      class={cn("mt-4 text-sm text-slate-400", props.class)}
      {...others}
    />
  )
}
