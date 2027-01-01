import axios, { isAxiosError, type AxiosRequestConfig } from 'axios'

export class ApiError extends Error {
  status: number
  code: string
  fields?: Record<string, string>
  reference?: string

  constructor(status: number, code: string, message: string, fields?: Record<string, string>, reference?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
    this.reference = reference
  }
}

const http = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? 'http://localhost:5000'}/api/v1`,
  withCredentials: true, // send the HTTP-only login cookie
})

let refreshing: Promise<unknown> | null = null
let onSessionEnd: () => void = () => {}
export const setSessionEndHandler = (handler: () => void) => {
  onSessionEnd = handler
}

http.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isAxiosError(error)) throw error
  const config = error.config as (AxiosRequestConfig & { retried?: boolean }) | undefined
  // An expired access token is renewed once, then the request is repeated.
  if (error.response?.status === 401 && config && !config.retried && !config.url?.startsWith('/auth/')) {
    config.retried = true
    refreshing ??= http.post('/auth/refresh').finally(() => {
      refreshing = null
    })
    const renewed = await refreshing.then(() => true, () => false)
    if (renewed) return http.request(config)
    onSessionEnd()
  }
  const body = error.response?.data?.error
  throw new ApiError(
    error.response?.status ?? 0,
    body?.code ?? 'NETWORK_ERROR',
    body?.message ?? 'Cannot reach the server',
    body?.fields,
    body?.reference,
  )
})

async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await http.request<{ data: T }>(config)
  return response.data.data
}

export type PageMeta = { page: number; pageSize: number; total: number; totalPages: number }

export const api = {
  get: <T>(url: string, params?: object) => request<T>({ method: 'get', url, params }),
  post: <T>(url: string, data?: unknown) => request<T>({ method: 'post', url, data }),
  put: <T>(url: string, data?: unknown) => request<T>({ method: 'put', url, data }),
  patch: <T>(url: string, data?: unknown) => request<T>({ method: 'patch', url, data }),
  delete: <T>(url: string, params?: object) => request<T>({ method: 'delete', url, params }),
  /** For lists: keeps both the rows and the page information. */
  list: async <T>(url: string, params?: object) => {
    const response = await http.get<{ data: T[]; meta: PageMeta }>(url, { params })
    return response.data
  },
}
