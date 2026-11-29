import { Show, createSignal } from "solid-js"
import * as v from "valibot"
import { createForm, useRouter, valiForm, type SubmitHandler } from "@repo/libs"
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
import { EyeIcon, EyeOffIcon } from "../../components/Icons.tsx"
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
  const { startLogin, verifyLogin } = useAuth()
  const router = useRouter()
  const [formError, setFormError] = createSignal<string | null>(null)
  const [showPassword, setShowPassword] = createSignal(false)
  const [step, setStep] = createSignal<"credentials" | "two-factor">(
    "credentials"
  )
  const [challengeId, setChallengeId] = createSignal<string | null>(null)
  const [otpCode, setOtpCode] = createSignal("")
  const [verifying, setVerifying] = createSignal(false)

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
      const id = await startLogin(values.email.trim(), values.password)
      setChallengeId(id)
      setOtpCode("")
      setStep("two-factor")
    } catch (err) {
      setFormError(getErrorMessage(err, "Invalid email or password"))
    }
  }

  const handleVerifyOtp = async (e: Event) => {
    e.preventDefault()
    const id = challengeId()
    const code = otpCode().replace(/\D/g, "").slice(0, 6)
    if (!id || code.length !== 6) {
      setFormError("Enter the 6-digit code from Telegram")
      return
    }
    setFormError(null)
    setVerifying(true)
    try {
      await verifyLogin(id, code)
      router.navigate("/", { replace: true })
    } catch (err) {
      setFormError(getErrorMessage(err, "Invalid verification code"))
    } finally {
      setVerifying(false)
    }
  }

  const backToCredentials = () => {
    setStep("credentials")
    setChallengeId(null)
    setOtpCode("")
    setFormError(null)
  }

  return (
    <div class="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#080b16] px-4 py-8 text-slate-100 sm:px-6">
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div class="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div class="absolute -right-32 -bottom-48 h-[32rem] w-[32rem] rounded-full bg-fuchsia-600/15 blur-3xl" />
        <div class="absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.045)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)] bg-[size:40px_40px]" />
      </div>
      <Card class="w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70 shadow-2xl ring-0 shadow-black/40 backdrop-blur-2xl">
        <div class="grid md:grid-cols-[1.05fr_0.95fr]">
          <CardHeader class="relative flex min-h-56 flex-col justify-between overflow-hidden border-b border-white/10 bg-gradient-to-br from-indigo-500/15 via-slate-900/30 to-fuchsia-500/10 px-6 py-8 sm:px-10 md:min-h-[34rem] md:border-r md:border-b-0 md:px-12 md:py-12">
            <div
              aria-hidden="true"
              class="absolute top-20 -right-12 h-56 w-56 rounded-full border border-white/10 md:top-28 md:-right-20 md:h-80 md:w-80"
            />
            <div
              aria-hidden="true"
              class="absolute top-28 -right-2 h-40 w-40 rounded-full border border-indigo-300/15 md:top-36 md:right-0 md:h-64 md:w-64"
            />
            <div class="relative flex items-center gap-4 md:items-start">
              <span class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-400 to-fuchsia-500 text-lg font-bold text-white shadow-lg shadow-indigo-950/50 md:h-14 md:w-14">
                DP
              </span>
              <div class="md:space-y-2">
                <CardTitle class="text-xl font-bold tracking-tight text-white md:text-2xl">
                  dedypry Admin
                </CardTitle>
                <CardDescription class="text-sm text-slate-400">
                  Workspace administrator
                </CardDescription>
              </div>
            </div>
            <div class="relative mt-8 md:mt-0">
              <div class="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/[0.06] px-3 py-1.5 text-xs font-medium text-emerald-200">
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
                Private administration portal
              </div>
              <p class="max-w-md text-2xl leading-tight font-semibold tracking-tight text-white sm:text-3xl md:text-4xl">
                Your work,{" "}
                <span class="bg-gradient-to-r from-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
                  beautifully
                </span>{" "}
                in sync.
              </p>
              <CardDescription class="mt-4 max-w-sm text-sm leading-6 text-slate-400 md:text-base">
                Sign in to manage your portfolio, publish stories, and stay on
                top of new messages.
              </CardDescription>
            </div>
            <p class="relative mt-8 text-xs text-slate-500 md:mt-0">
              Secure access · Authorized users only
            </p>
          </CardHeader>

          <Show
            when={step() === "two-factor"}
            fallback={
              <Form
                onSubmit={handleSubmit}
                class="flex flex-col justify-center space-y-6 p-6 sm:p-10 md:px-12 md:py-14"
              >
                <CardContent class="space-y-5 px-0">
                  <div class="mb-2 space-y-2">
                    <p class="text-xs font-semibold tracking-[0.2em] text-indigo-300 uppercase">
                      Welcome back
                    </p>
                    <h1 class="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                      Sign in to your account
                    </h1>
                    <p class="text-sm leading-6 text-slate-400">
                      Enter your administrator credentials to continue.
                    </p>
                  </div>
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
                        class="[&_input]:border-white/10 [&_input]:bg-white/[0.04] [&_input]:text-white [&_input]:placeholder:text-slate-500 [&_label]:text-slate-300"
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
                        class="[&_input]:border-white/10 [&_input]:bg-white/[0.04] [&_input]:text-white [&_input]:placeholder:text-slate-500 [&_label]:text-slate-300"
                        rightElement={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            tabindex={-1}
                            class="text-slate-400 hover:text-slate-200"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={
                              showPassword() ? "Hide password" : "Show password"
                            }
                            title={
                              showPassword() ? "Hide password" : "Show password"
                            }
                          >
                            {showPassword() ? (
                              <EyeOffIcon size={16} />
                            ) : (
                              <EyeIcon size={16} />
                            )}
                          </Button>
                        }
                      />
                    )}
                  </Field>

                  <Show when={formError()}>
                    {(err) => (
                      <Alert variant="destructive">
                        <AlertDescription class="text-xs">
                          {err()}
                        </AlertDescription>
                      </Alert>
                    )}
                  </Show>

                  <Button
                    type="submit"
                    variant="gradient"
                    size="lg"
                    disabled={loginForm.submitting}
                    class="h-11 w-full rounded-xl font-semibold shadow-lg shadow-indigo-950/30 transition-transform hover:-translate-y-0.5"
                  >
                    {loginForm.submitting ? "Checking…" : "Continue"}
                  </Button>
                </CardContent>
              </Form>
            }
          >
            <form
              onSubmit={handleVerifyOtp}
              class="flex flex-col justify-center space-y-6 p-6 sm:p-10 md:px-12 md:py-14"
            >
              <CardContent class="space-y-5 px-0">
                <div class="mb-2 space-y-2">
                  <p class="text-xs font-semibold tracking-[0.2em] text-indigo-300 uppercase">
                    Two-factor
                  </p>
                  <h1 class="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    Check Telegram
                  </h1>
                  <p class="text-sm leading-6 text-slate-400">
                    We sent a 6-digit code to the administrator Telegram chat.
                    Enter it below to finish signing in.
                  </p>
                </div>

                <TextInput
                  label="Verification code"
                  value={otpCode()}
                  onValueChange={(v) =>
                    setOtpCode(v.replace(/\D/g, "").slice(0, 6))
                  }
                  inputmode="numeric"
                  autocomplete="one-time-code"
                  required
                  placeholder="000000"
                  disabled={verifying()}
                  class="[&_input]:border-white/10 [&_input]:bg-white/[0.04] [&_input]:text-center [&_input]:font-mono [&_input]:text-lg [&_input]:tracking-[0.35em] [&_input]:text-white [&_input]:placeholder:text-slate-500 [&_label]:text-slate-300"
                />

                <Show when={formError()}>
                  {(err) => (
                    <Alert variant="destructive">
                      <AlertDescription class="text-xs">
                        {err()}
                      </AlertDescription>
                    </Alert>
                  )}
                </Show>

                <Button
                  type="submit"
                  variant="gradient"
                  size="lg"
                  disabled={verifying() || otpCode().length !== 6}
                  class="h-11 w-full rounded-xl font-semibold shadow-lg shadow-indigo-950/30"
                >
                  {verifying() ? "Verifying…" : "Verify & sign in"}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  class="w-full text-slate-400 hover:text-white"
                  disabled={verifying()}
                  onClick={backToCredentials}
                >
                  Back to credentials
                </Button>
              </CardContent>
            </form>
          </Show>
        </div>
      </Card>
    </div>
  )
}
