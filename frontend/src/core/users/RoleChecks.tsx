import type { Role } from './types'

type Props = { roles: Role[]; selected: string[]; onChange: (selected: string[]) => void }

export function RoleChecks({ roles, selected, onChange }: Props) {
  return (
    <fieldset>
      <legend className="mb-1 text-label-lg">Roles</legend>
      {roles.map((role) => (
        <label key={role.code} className="flex items-center gap-2 py-1 text-body-md">
          <input
            type="checkbox"
            checked={selected.includes(role.code)}
            onChange={(e) =>
              onChange(e.target.checked ? [...selected, role.code] : selected.filter((c) => c !== role.code))
            }
          />
          {role.name}
        </label>
      ))}
    </fieldset>
  )
}
