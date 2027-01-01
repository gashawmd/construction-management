import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './app/guards/ProtectedRoute'
import { RequirePermission } from './app/guards/RequirePermission'
import { HomePage } from './app/routes/HomePage'
import { PreviewPage } from './app/PreviewPage'
import { EmptyState } from './components/ui/EmptyState'
import { AuthProvider } from './core/auth/AuthProvider'
import { ForgotPasswordPage } from './core/auth/ForgotPasswordPage'
import { LoginPage } from './core/auth/LoginPage'
import { ResetPasswordPage } from './core/auth/ResetPasswordPage'
import { OrganizationProfilePage } from './core/organizations/OrganizationProfilePage'
import { OrganizationsPage } from './core/organizations/OrganizationsPage'
import { SettingsPage } from './core/settings/SettingsPage'
import { AuditPage } from './core/audit/AuditPage'
import { ProfilePage } from './core/users/ProfilePage'
import { RegisterPage } from './core/organizations/RegisterPage'
import { ProjectMembersPage } from './core/users/ProjectMembersPage'
import { UsersPage } from './core/users/UsersPage'
import { AppLayout } from './layouts/AppLayout'
import { NAV } from './layouts/navConfig'

// Each module replaces its placeholder with a real page.
function Placeholder({ title }: { title: string }) {
  return (
    <>
      <h1 className="mb-4 text-headline-lg">{title}</h1>
      <EmptyState title="Coming soon" message="This page will be built with its module." />
    </>
  )
}

// Finished pages by navigation path.
const PAGES: Record<string, React.ReactElement> = {
  '/admin/users': <UsersPage />,
  '/admin/audit': <AuditPage />,
  '/admin/settings': <SettingsPage />,
  '/admin/members': <ProjectMembersPage />,
  '/admin/organization': <OrganizationProfilePage />,
  '/platform/organizations': <OrganizationsPage />,
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              {NAV.flatMap((section) => section.items).map((item) =>
                item.permission ? (
                  <Route key={item.path} element={<RequirePermission permission={item.permission} />}>
                    <Route path={item.path} element={PAGES[item.path] ?? <Placeholder title={item.label} />} />
                  </Route>
                ) : null,
              )}
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/preview" element={<PreviewPage />} />
              <Route path="*" element={<Placeholder title="Page not found" />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
