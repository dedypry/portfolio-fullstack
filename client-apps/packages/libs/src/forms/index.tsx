import type { JSX } from "@solidjs/web"
import { createMemo, createStore, snapshot, type StoreSetter } from "solid-js"
import * as v from "valibot"

type Primitive =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | null
  | undefined
  | Date

export type FieldPath<T> = T extends Primitive | readonly unknown[]
  ? never
  : {
      [K in keyof T & string]: NonNullable<T[K]> extends
        | Primitive
        | readonly unknown[]
        ? K
        : K | `${K}.${FieldPath<NonNullable<T[K]>>}`
    }[keyof T & string]

export type FieldPathValue<
  T,
  P extends string,
> = P extends `${infer K}.${infer Rest}`
  ? K extends keyof T
    ? FieldPathValue<NonNullable<T[K]>, Rest>
    : unknown
  : P extends keyof T
    ? T[P]
    : unknown

export type ValidateFormFn<T extends Record<string, unknown>> = (
  values: T
) => Record<string, string> | Promise<Record<string, string>>

export type SubmitHandler<T extends Record<string, unknown>> = (
  values: T,
  event: SubmitEvent
) => void | Promise<void>

export interface FieldStore<V> {
  readonly name: string
  readonly value: V
  readonly error: string
  readonly touched: boolean
  readonly dirty: boolean
}

export interface FieldElementProps {
  name: string
  onInput: (
    e: InputEvent & {
      currentTarget: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    }
  ) => void
  onChange: (
    e: Event & {
      currentTarget: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    }
  ) => void
  onBlur: (e: FocusEvent) => void
}

interface InternalFormState<T extends Record<string, unknown>> {
  values: T
  initialValues: T
  errors: Record<string, string>
  touched: Record<string, boolean>
  submitting: boolean
  submitted: boolean
  dirty: boolean
  invalid: boolean
}

export interface FormStore<T extends Record<string, unknown>> {
  readonly submitting: boolean
  readonly submitted: boolean
  readonly dirty: boolean
  readonly invalid: boolean
  readonly values: T
  readonly errors: Record<string, string>
  /** @internal */
  readonly _state: InternalFormState<T>
  /** @internal */
  readonly _setState: StoreSetter<InternalFormState<T>>
  /** @internal */
  readonly _validate?: ValidateFormFn<T>
}

function cloneValue<T>(val: T): T {
  if (typeof structuredClone === "function") {
    return structuredClone(val)
  }
  return JSON.parse(JSON.stringify(val)) as T
}

function getAtPath(obj: unknown, path: string): unknown {
  if (!path) return obj
  const parts = path.split(".")
  let cur: unknown = obj
  for (const part of parts) {
    if (cur == null || typeof cur !== "object") return undefined
    cur = (cur as Record<string, unknown>)[part]
  }
  return cur
}

function setAtPath(obj: Record<string, unknown>, path: string, value: unknown) {
  const parts = path.split(".")
  let cur: Record<string, unknown> = obj
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i]!
    const next = cur[key]
    if (next == null || typeof next !== "object") {
      cur[key] = {}
    }
    cur = cur[key] as Record<string, unknown>
  }
  cur[parts[parts.length - 1]!] = value
}

function isValueEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, idx) => isValueEqual(v, b[idx]))
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const keysA = Object.keys(a as Record<string, unknown>)
    const keysB = Object.keys(b as Record<string, unknown>)
    if (keysA.length !== keysB.length) return false
    return keysA.every((k) =>
      isValueEqual(
        (a as Record<string, unknown>)[k],
        (b as Record<string, unknown>)[k]
      )
    )
  }
  return false
}

function hasAnyError(errors: Record<string, string>): boolean {
  return Object.values(errors).some((msg) => Boolean(msg))
}

export function valiForm<T extends Record<string, unknown>>(
  schema: v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>
): ValidateFormFn<T> {
  return (values) => {
    const result = v.safeParse(schema, values)
    const errors: Record<string, string> = {}
    if (!result.success) {
      for (const issue of result.issues) {
        const path =
          issue.path
            ?.map((item) => String(item.key))
            .filter((part) => part.length > 0)
            .join(".") ?? ""
        if (path && !errors[path]) {
          errors[path] = issue.message
        }
      }
    }
    return errors
  }
}

export function getValue<
  T extends Record<string, unknown>,
  N extends FieldPath<T>,
>(form: FormStore<T>, name: N): FieldPathValue<T, N> {
  return getAtPath(form.values, name) as FieldPathValue<T, N>
}

export function setValue<
  T extends Record<string, unknown>,
  N extends FieldPath<T>,
>(form: FormStore<T>, name: N, value: FieldPathValue<T, N>): void {
  form._setState((s) => {
    setAtPath(s.values as Record<string, unknown>, name, value)
    s.dirty = !isValueEqual(snapshot(s.values), snapshot(s.initialValues))
    if (s.errors[name]) {
      delete s.errors[name]
      s.invalid = hasAnyError(s.errors)
    }
  })

  if (form._validate && (form._state.touched[name] || form._state.submitted)) {
    const currentValues = cloneValue(snapshot(form._state.values))
    void Promise.resolve(form._validate(currentValues)).then((nextErrors) => {
      form._setState((s) => {
        const msg = nextErrors[name]
        if (msg) {
          s.errors[name] = msg
        } else {
          delete s.errors[name]
        }
        s.invalid = hasAnyError(s.errors)
      })
    })
  }
}

export function setValues<T extends Record<string, unknown>>(
  form: FormStore<T>,
  nextValues: T
): void {
  const cloned = cloneValue(nextValues)
  form._setState((s) => {
    s.values = cloneValue(cloned)
    s.initialValues = cloneValue(cloned)
    s.errors = {}
    s.touched = {}
    s.dirty = false
    s.invalid = false
  })
}

export function setError<T extends Record<string, unknown>>(
  form: FormStore<T>,
  name: FieldPath<T> | (string & {}),
  error: string
): void {
  form._setState((s) => {
    if (error) {
      s.errors[name] = error
    } else {
      delete s.errors[name]
    }
    s.invalid = hasAnyError(s.errors)
  })
}

export function clearErrors<T extends Record<string, unknown>>(
  form: FormStore<T>
): void {
  form._setState((s) => {
    s.errors = {}
    s.invalid = false
  })
}

export function reset<T extends Record<string, unknown>>(
  form: FormStore<T>,
  nextInitialValues?: T
): void {
  form._setState((s) => {
    const target = nextInitialValues
      ? cloneValue(nextInitialValues)
      : cloneValue(snapshot(s.initialValues))
    s.initialValues = cloneValue(target)
    s.values = cloneValue(target)
    s.errors = {}
    s.touched = {}
    s.dirty = false
    s.invalid = false
    s.submitted = false
  })
}

export async function validateForm<T extends Record<string, unknown>>(
  form: FormStore<T>
): Promise<boolean> {
  if (!form._validate) return true
  const currentValues = cloneValue(snapshot(form._state.values))
  const nextErrors = await form._validate(currentValues)
  form._setState((s) => {
    s.errors = { ...nextErrors }
    s.invalid = hasAnyError(s.errors)
  })
  return !hasAnyError(nextErrors)
}

export function createForm<T extends Record<string, unknown>>(options: {
  initialValues: T
  validate?: ValidateFormFn<T>
}) {
  const seed = cloneValue(options.initialValues)
  const [state, setState] = createStore<InternalFormState<T>>({
    values: cloneValue(seed),
    initialValues: cloneValue(seed),
    errors: {},
    touched: {},
    submitting: false,
    submitted: false,
    dirty: false,
    invalid: false,
  })

  const form: FormStore<T> = {
    get submitting() {
      return state.submitting
    },
    get submitted() {
      return state.submitted
    },
    get dirty() {
      return state.dirty
    },
    get invalid() {
      return state.invalid
    },
    get values() {
      return state.values
    },
    get errors() {
      return state.errors
    },
    _state: state,
    _setState: setState,
    _validate: options.validate,
  }

  function Form(props: {
    onSubmit: SubmitHandler<T>
    class?: string
    id?: string
    children: JSX.Element
  }) {
    const handleSubmit = async (e: SubmitEvent) => {
      e.preventDefault()
      if (state.submitting) return
      setState((s) => {
        s.submitted = true
        s.submitting = true
      })
      try {
        const valid = await validateForm(form)
        if (!valid) return
        const cleanValues = cloneValue(snapshot(state.values))
        await props.onSubmit(cleanValues, e)
      } finally {
        setState((s) => {
          s.submitting = false
        })
      }
    }

    return (
      <form
        id={props.id}
        novalidate
        onSubmit={(e) => void handleSubmit(e)}
        class={props.class}
      >
        {props.children}
      </form>
    )
  }

  function Field<N extends FieldPath<T>>(props: {
    name: N
    children: (
      field: FieldStore<FieldPathValue<T, N>>,
      fieldProps: FieldElementProps
    ) => JSX.Element
  }) {
    const field: FieldStore<FieldPathValue<T, N>> = {
      get name() {
        return props.name
      },
      get value() {
        return getAtPath(state.values, props.name) as FieldPathValue<T, N>
      },
      get error() {
        return state.errors[props.name] ?? ""
      },
      get touched() {
        return Boolean(state.touched[props.name])
      },
      get dirty() {
        return !isValueEqual(
          getAtPath(state.values, props.name),
          getAtPath(state.initialValues, props.name)
        )
      },
    }

    const extractValue = (
      el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    ) => {
      if (el instanceof HTMLInputElement && el.type === "checkbox") {
        return el.checked
      }
      return el.value
    }

    const fieldProps: FieldElementProps = {
      get name() {
        return props.name
      },
      onInput: (e) => {
        setValue(
          form,
          props.name,
          extractValue(e.currentTarget) as FieldPathValue<T, N>
        )
      },
      onChange: (e) => {
        setValue(
          form,
          props.name,
          extractValue(e.currentTarget) as FieldPathValue<T, N>
        )
      },
      onBlur: () => {
        setState((s) => {
          s.touched[props.name] = true
        })
        if (options.validate) {
          const currentValues = cloneValue(snapshot(state.values))
          void Promise.resolve(options.validate(currentValues)).then(
            (nextErrors) => {
              setState((s) => {
                const msg = nextErrors[props.name]
                if (msg) {
                  s.errors[props.name] = msg
                } else {
                  delete s.errors[props.name]
                }
                s.invalid = hasAnyError(s.errors)
              })
            }
          )
        }
      },
    }

    return createMemo(() => {
      getAtPath(state.values, props.name)
      return props.children(field, fieldProps)
    }) as unknown as JSX.Element
  }

  return [form, { Form, Field }] as const
}
