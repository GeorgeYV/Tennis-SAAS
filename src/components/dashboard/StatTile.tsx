type StatTileProps = {
  label: string
  value: string
  // Same metric for the 30 days before, e.g. "30 días antes: 4".
  comparison?: string
  tone?: 'default' | 'alert'
}

export function StatTile({ label, value, comparison, tone = 'default' }: StatTileProps) {
  return (
    <div className={tone === 'alert' ? 'rounded-lg border-2 border-destructive p-4' : 'rounded-lg border-2 p-4'}>
      <p className="font-semibold text-muted-foreground">{label}</p>
      <p className={tone === 'alert' ? 'text-4xl font-bold text-destructive' : 'text-4xl font-bold'}>{value}</p>
      {comparison && <p className="mt-1 text-sm text-muted-foreground">{comparison}</p>}
    </div>
  )
}
