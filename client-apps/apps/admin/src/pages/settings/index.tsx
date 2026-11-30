import { Show, createSignal } from "solid-js"
import * as v from "valibot"
import {
  createForm,
  reset,
  setError,
  valiForm,
  type SubmitHandler,
} from "@repo/libs"
import { Alert, AlertDescription, Button, TextInput } from "@repo/ui"
import { EyeIcon, EyeOffIcon } from "../../components/Icons.tsx"
import { FormCard, PageHeader } from "../../components/FormPrimitives.tsx"
import { changeAdminPassword, getErrorMessage } from "../../lib/api.ts"

const ChangePasswordSchema = v.object({
  currentPassword: v.pipe(
    v.string(),
    v.nonEmpty("Current password is required")
  ),
  newPassword: v.pipe(
    v.string(),
    v.minLength(8, "At least 8 characters"),
    v.maxLength(128)
  ),
  confirmPassword: v.pipe(v.string(), v.nonEmpty("Confirm your new password")),
})

type ChangePasswordValues = v.InferInput<typeof ChangePasswordSchema>

export function SettingsPage() {
  const [formError, setFormError] = createSignal<string | null>(null)
  const [success, setSuccess] = createSignal<string | null>(null)
  const [showCurrent, setShowCurrent] = createSignal(false)
  const [showNew, setShowNew] = createSignal(false)
  const [showConfirm, setShowConfirm] = createSignal(false)

  const [pwdForm, { Form, Field }] = createForm<ChangePasswordValues>({
    initialValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    validate: valiForm(ChangePasswordSchema),
  })

  const toggleBtn = (on: () => boolean, set: (v: boolean) => void) => (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      tabindex={-1}
      class="text-slate-400 hover:text-slate-200"
      onClick={() => set(!on())}
      aria-label={on() ? "Hide password" : "Show password"}
      title={on() ? "Hide password" : "Show password"}
    >
      {on() ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
    </Button>
  )

  const handleSubmit: SubmitHandler<ChangePasswordValues> = async (values) => {
    setFormError(null)
    setSuccess(null)
    if (values.newPassword !== values.confirmPassword) {
      setError(pwdForm, "confirmPassword", "Passwords do not match")
      return
    }
    try {
      await changeAdminPassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      })
      reset(pwdForm, {
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      })
      setSuccess("Password updated successfully.")
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to change password"))
    }
  }

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Account security and sign-in preferences."
      />

      <Form onSubmit={handleSubmit} class="max-w-lg space-y-4">
        <FormCard
          title="Change password"
          description="Use a strong password you do not reuse on other sites."
        >
          <Field name="currentPassword">
            {(field, fieldProps) => (
              <TextInput
                {...fieldProps}
                label="Current password"
                type={showCurrent() ? "text" : "password"}
                autocomplete="current-password"
                required
                value={field.value}
                isInvalid={Boolean(field.error)}
                errorMessage={field.error}
                disabled={pwdForm.submitting}
                rightElement={toggleBtn(showCurrent, setShowCurrent)}
              />
            )}
          </Field>

          <Field name="newPassword">
            {(field, fieldProps) => (
              <TextInput
                {...fieldProps}
                label="New password"
                type={showNew() ? "text" : "password"}
                autocomplete="new-password"
                required
                value={field.value}
                isInvalid={Boolean(field.error)}
                errorMessage={field.error}
                disabled={pwdForm.submitting}
                description="Minimum 8 characters."
                rightElement={toggleBtn(showNew, setShowNew)}
              />
            )}
          </Field>

          <Field name="confirmPassword">
            {(field, fieldProps) => (
              <TextInput
                {...fieldProps}
                label="Confirm new password"
                type={showConfirm() ? "text" : "password"}
                autocomplete="new-password"
                required
                value={field.value}
                isInvalid={Boolean(field.error)}
                errorMessage={field.error}
                disabled={pwdForm.submitting}
                rightElement={toggleBtn(showConfirm, setShowConfirm)}
              />
            )}
          </Field>

          <Show when={success()}>
            {(msg) => (
              <Alert variant="success">
                <AlertDescription>{msg()}</AlertDescription>
              </Alert>
            )}
          </Show>

          <Show when={formError()}>
            {(err) => (
              <Alert variant="destructive">
                <AlertDescription>{err()}</AlertDescription>
              </Alert>
            )}
          </Show>

          <div class="flex justify-end">
            <Button
              type="submit"
              variant="gradient"
              disabled={pwdForm.submitting}
              class="h-10 rounded-xl px-5"
            >
              {pwdForm.submitting ? "Saving…" : "Update password"}
            </Button>
          </div>
        </FormCard>
      </Form>
    </>
  )
}
