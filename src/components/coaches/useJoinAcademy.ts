import { useCallback } from 'react'
import { useNavigate } from 'react-router'

import { useSession } from '@/app/useSession'
import { joinWithCode } from '@/services/family'

import type { JoinAcademyValues } from './JoinAcademyForm'
import { MembershipCheckError } from '@/lib/membershipCheckError'

// Redeems a coach invitation or a family code and opens the academy.
// If the answer is lost, the server may still have saved the join: reload
// the membership, and if one exists the route guard moves the user into the
// app. If even that fails, throw MembershipCheckError so the form offers a
// page reload instead of letting the user resend a code that may be used.
export function useJoinAcademy() {
  const { refreshMembership } = useSession()
  const navigate = useNavigate()

  return useCallback(
    async ({ code, displayName }: JoinAcademyValues) => {
      try {
        await joinWithCode(code, displayName)
      } catch (err) {
        try {
          await refreshMembership()
        } catch {
          throw new MembershipCheckError()
        }
        throw err
      }
      try {
        await refreshMembership()
        navigate('/', { replace: true })
      } catch (err) {
        console.error('Could not refresh membership after joining', err)
        window.location.assign('/')
      }
    },
    [refreshMembership, navigate],
  )
}
