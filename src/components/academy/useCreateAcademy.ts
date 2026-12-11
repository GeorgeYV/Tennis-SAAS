import { useCallback } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { MembershipCheckError } from '@/lib/membershipCheckError'
import { createAcademy, uploadAcademyLogo } from '@/services/academies'

import type { BrandingFormValues } from './BrandingForm'

// Creates the academy (caller becomes owner), uploads the optional logo and
// opens the app. If the create answer is lost, the server may still have
// created it: reload the membership so the route guard opens the academy,
// and never replay the create (the database also refuses a second one).
export function useCreateAcademy() {
  const { refreshMembership } = useSession()
  const navigate = useNavigate()

  return useCallback(
    async ({ name, primaryColor, logoFile }: BrandingFormValues) => {
      let academy
      try {
        academy = await createAcademy({ name, primaryColor })
      } catch (err) {
        try {
          await refreshMembership()
        } catch {
          throw new MembershipCheckError()
        }
        throw err
      }

      let logoFailed = false
      if (logoFile) {
        // The academy already exists: a logo failure must not block onboarding.
        try {
          await uploadAcademyLogo(academy, logoFile)
        } catch (err) {
          console.error('Logo upload failed', err)
          logoFailed = true
        }
      }
      try {
        await refreshMembership()
        navigate(logoFailed ? '/ajustes' : '/', { replace: true, state: { logoFailed } })
      } catch (err) {
        console.error('Could not refresh membership after creating the academy', err)
        // Query flag survives the full reload (router state does not).
        window.location.assign(logoFailed ? '/ajustes?logo=fallido' : '/')
      }
    },
    [refreshMembership, navigate],
  )
}
