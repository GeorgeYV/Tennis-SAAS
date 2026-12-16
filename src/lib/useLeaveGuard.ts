import { useEffect } from 'react'
import { useBlocker, type Blocker } from 'react-router'

// Holds in-app navigation while `active` is true so the page can ask the
// user first, and makes the browser ask before closing or reloading the tab.
export function useLeaveGuard(active: boolean): Blocker {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => active && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!active) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])

  // Changes were saved while a navigation was on hold: let it go through.
  useEffect(() => {
    if (!active && blocker.state === 'blocked') blocker.proceed()
  }, [active, blocker])

  return blocker
}
