export type User = { id: string; fullName: string; email: string | null; username?: string | null; status: string; roles: string[] }
export type Role = { code: string; name: string }
