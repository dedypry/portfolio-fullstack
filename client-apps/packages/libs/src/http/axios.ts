import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type CreateAxiosDefaults,
} from "axios"

export interface CreateHttpClientOptions extends CreateAxiosDefaults {
  /** Optional token getter injected into Authorization header as Bearer token. */
  getToken?: () => string | null | undefined
  /** Optional locale getter injected into Accept-Language header. */
  getLocale?: () => string | null | undefined
}

/** Create a configured Axios instance with optional auth and locale headers. */
export function createHttpClient(options: CreateHttpClientOptions = {}): AxiosInstance {
  const { getToken, getLocale, ...axiosConfig } = options

  const instance = axios.create({
    timeout: 15_000,
    withCredentials: true,
    headers: {
      "Content-Type": "application/json",
      ...axiosConfig.headers,
    },
    ...axiosConfig,
  })

  instance.interceptors.request.use((config) => {
    const token = getToken?.()
    if (token) {
      config.headers.set("Authorization", `Bearer ${token}`)
    }

    const locale = getLocale?.()
    if (locale) {
      config.headers.set("Accept-Language", locale)
    }

    return config
  })

  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => Promise.reject(error)
  )

  return instance
}

const meta =
  typeof import.meta !== "undefined"
    ? (import.meta as unknown as { env?: Record<string, string | undefined> })
    : undefined

const envBaseUrl = (
  typeof meta?.env?.VITE_API_BASE_URL === "string" &&
  meta.env.VITE_API_BASE_URL.trim().length > 0
    ? meta.env.VITE_API_BASE_URL
    : "http://localhost:6756"
).replace(/\/$/, "")

/** Default shared Axios HTTP client instance. */
export const httpClient = createHttpClient({
  baseURL: envBaseUrl,
  withCredentials: true,
})

const envOrigin = (
  typeof meta?.env?.VITE_API_ORIGIN === "string" &&
  meta.env.VITE_API_ORIGIN.trim().length > 0
    ? meta.env.VITE_API_ORIGIN
    : envBaseUrl
).replace(/\/$/, "")

/** Resolve relative /uploads/... or external asset URLs cleanly. */
export function resolveAssetUrl(path: string | null | undefined): string {
  if (!path) return ""
  if (/^https?:\/\//i.test(path) || path.startsWith("data:")) return path
  if (envOrigin && path.startsWith("/")) return `${envOrigin}${path}`
  return path
}

export { axios }
export type { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse, CreateAxiosDefaults }
