import { NavLink } from 'react-router-dom'
import { NAV } from './navConfig'

type Props = { permissions: Set<string>; open: boolean; onNavigate: () => void }

export function Sidebar({ permissions, open, onNavigate }: Props) {
  return (
    <nav
      aria-label="Main"
      className={`fixed inset-y-0 left-0 z-20 w-64 overflow-y-auto bg-(--sidebar-bg) p-3 text-(--sidebar-text) md:block ${open ? 'block' : 'hidden'}`}
    >
      <p className="px-3 py-3 text-headline-sm">Construction Management</p>
      {NAV.map((section, index) => {
        const items = section.items.filter((item) => !item.permission || [item.permission].flat().some((p) => permissions.has(p)))
        if (items.length === 0) return null
        return (
          <div key={section.group ?? index} className="mt-3">
            {section.group && <p className="px-3 py-1 text-label-sm text-(--sidebar-text-muted)">{section.group}</p>}
            {items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `block border-l-4 px-3 py-2 text-body-md ${isActive ? 'border-(--sidebar-active-accent) bg-(--sidebar-active-bg)' : 'border-transparent hover:bg-(--sidebar-active-bg)'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        )
      })}
    </nav>
  )
}
