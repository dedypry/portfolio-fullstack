import type { JSX } from "@solidjs/web"
import { For } from "solid-js"
import { Link } from "@repo/libs"
import {
  Button,
  Card,
  CardContent,
  Skeleton,
  type ButtonProps,
} from "@repo/ui"

export function LinkButton(
  props: ButtonProps<typeof Link> & { href: string; children?: JSX.Element }
) {
  const { href, ...rest } = props
  return <Button as={Link} href={href} {...rest} />
}

export function ListPageSkeleton(props?: { rows?: number }) {
  return (
    <Card class="border-white/10 bg-white/[0.03] ring-white/10">
      <CardContent class="space-y-3 p-6">
        <For each={Array.from({ length: props?.rows ?? 5 })}>
          {() => <Skeleton class="h-10 w-full rounded-lg" />}
        </For>
      </CardContent>
    </Card>
  )
}