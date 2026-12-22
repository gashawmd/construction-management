import { useCallback, useState, type ReactNode } from 'react'
import { ToastContext, type ToastTone } from './toastContext'

const TONES: Record<ToastTone, string> = {
  success: 'bg-success-container text-on-success-container',
  error: 'bg-error-container text-on-error-container',
  info: 'bg-info-container text-on-info-container',
}

type Toast = { id: string; message: string; tone: ToastTone }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const show = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = crypto.randomUUID()
    setToasts((list) => [...list, { id, message, tone }])
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4000)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 space-y-2">
        {toasts.map((t) => (
          <p key={t.id} className={`rounded-md px-4 py-3 text-body-md shadow-lg ${TONES[t.tone]}`}>{t.message}</p>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
