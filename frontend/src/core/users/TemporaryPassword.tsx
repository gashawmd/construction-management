import { NoticeBanner } from '../../components/ui/NoticeBanner'

export function TemporaryPassword({ value }: { value: string }) {
  return (
    <NoticeBanner tone="warning">
      Temporary password: <code className="select-all">{value}</code>
      <br />Shown only once. Give it to the user privately. It expires in 24 hours.
    </NoticeBanner>
  )
}
