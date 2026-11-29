import { Show, createSignal } from "solid-js"
import * as v from "valibot"
import {
  createForm,
  useRouter,
  valiForm,
  type SubmitHandler,
} from "@repo/libs"
import {
  Alert,
  AlertDescription,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  TextInput,
} from "@repo/ui"
import { useAuth } from "../../context/AuthContext.tsx"
import { getErrorMessage } from "../../lib/api.ts"

const LoginSchema = v.object({
  email: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Email is required"),
    v.email("Invalid email address")
  ),
  password: v.pipe(v.string(), v.nonEmpty("Password is required")),
})

type LoginFormValues = v.InferInput<typeof LoginSchema>

export function LoginPage() {
  const { login } = useAuth()
  const router = useRouter()
  const [formError, setFormError] = createSignal<string | null>(null)
  const [showPassword, setShowPassword] = createSignal(false)

  const [loginForm, { Form, Field }] = createForm<LoginFormValues>({
    initialValues: {
      email: "",
      password: "",
    },
    validate: valiForm(LoginSchema),
  })

  const handleSubmit: SubmitHandler<LoginFormValues> = async (values) => {
    setFormError(null)
    try {
      await login(values.email.trim(), values.password)
      router.navigate("/", { replace: true })
    } catch (err) {
      setFormError(getErrorMessage(err, "Invalid email or password"))
    }
  }

  return (
    <div class="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <Card class="w-full max-w-md rounded-3xl border-white/10 bg-white/[0.03] p-6 shadow-2xl ring-0 sm:p-8">
        <CardHeader class="px-0 pt-0 pb-6">
          <div class="flex items-center gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 font-bold text-white shadow-lg">
              DP
            </span>
            <div>
              <CardTitle class="text-lg font-bold text-white">
                dedypry Admin
              </CardTitle>
              <CardDescription class="text-xs text-slate-400">
                Sign in with your administrator account
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <Form onSubmit={handleSubmit} class="space-y-4">
          <CardContent class="space-y-4 px-0">
            <Field name="email">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label="Email"
                  type="email"
                  autocomplete="email"
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                  disabled={loginForm.submitting}
                  placeholder="admin@dedypry.site"
                />
              )}
            </Field>

            <Field name="password">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label="Password"
                  type={showPassword() ? "text" : "password"}
                  autocomplete="current-password"
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                  disabled={loginForm.submitting}
                  placeholder="••••••••"
                  rightElement={
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      tabindex={-1}
                      class="h-auto px-1.5 py-0.5 text-slate-400 hover:text-slate-200"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword() ? "Hide" : "Show"}
                    </Button>
                  }
                />
              )}
            </Field>

            <Show when={formError()}>
              {(err) => (
                <Alert variant="destructive">
                  <AlertDescription class="text-xs">{err()}</AlertDescription>
                </Alert>
              )}
            </Show>

            <Button
              type="submit"
              variant="gradient"
              size="lg"
              disabled={loginForm.submitting}
              class="h-10 w-full rounded-xl"
            >
              {loginForm.submitting ? "Signing in…" : "Sign in"}
            </Button>
          </CardContent>
        </Form>
      </Card>
    </div>
  )
}
