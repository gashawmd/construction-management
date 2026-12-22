import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { EmptyState } from './components/ui/EmptyState'
import { AppLayout } from './layouts/AppLayout'
import { PreviewPage } from './app/PreviewPage'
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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          {NAV.flatMap((section) => section.items).map((item) => (
            <Route key={item.path} path={item.path} element={<Placeholder title={item.label} />} />
          ))}
          <Route path="/preview" element={<PreviewPage />} />
          <Route path="*" element={<Placeholder title="Page not found" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
