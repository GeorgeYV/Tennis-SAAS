// App name and icon shown above the sign-in screens.
export function AppBrand() {
  return (
    <div className="mb-6 flex items-center justify-center gap-3">
      <img src="/favicon.svg" alt="" className="size-12" />
      <span className="text-2xl font-extrabold tracking-tight">Tennis SaaS</span>
    </div>
  )
}
