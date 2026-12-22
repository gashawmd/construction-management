import { createContext, useContext } from 'react'

export type ToastTone = 'success' | 'error' | 'info'

export const ToastContext = createContext<(message: string, tone?: ToastTone) => void>(() => {})

/** const toast = useToast(); toast('Saved', 'success') */
export const useToast = () => useContext(ToastContext)
