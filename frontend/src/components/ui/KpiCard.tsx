type Props = { label: string; value: string | number; hint?: string; loading?: boolean }

export function KpiCard({ label, value, hint, loading }: Props) {
  return (
    <div className="rounded-lg border border-outline-variant bg-surface p-4">
      <p className="text-label-sm text-on-surface-variant">{label}</p>
      {loading ? <div className="skeleton mt-2 h-8 w-24" /> : <p className="mt-1 text-headline-lg">{value}</p>}
      {hint && <p className="mt-1 text-body-sm text-on-surface-variant">{hint}</p>}
    </div>
  )
}
