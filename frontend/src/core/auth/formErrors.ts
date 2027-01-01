import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '../../services/apiClient'

// Puts server field errors under their inputs and returns the general message.
export function applyServerError<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>) {
  if (!(error instanceof ApiError)) return 'Something went wrong'
  for (const [field, message] of Object.entries(error.fields ?? {})) setError(field as Path<T>, { message })
  return error.message
}
