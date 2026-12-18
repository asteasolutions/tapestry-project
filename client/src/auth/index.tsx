import { useState } from 'react'
import { AuthService } from '../services/auth'
import { useObservable } from 'tapestry-core-client/src/components/lib/hooks/use-observable'
import { LoginMenu } from '../components/auth-dialog'
import { RegistrationDialog } from '../components/registration-dialog'
import { AUTH_PROVIDERS } from './providers-registry'

export const auth = new AuthService()

export function LoginButton() {
  const { pendingRegistration } = useObservable(auth)
  const [menuOpen, setMenuOpen] = useState(false)

  const isSingleProvider = AUTH_PROVIDERS.length === 1
  const SingleProviderComponent = AUTH_PROVIDERS.length === 1 ? AUTH_PROVIDERS[0].component : null

  return (
    <>
      {SingleProviderComponent ? (
        <SingleProviderComponent isSingleProvider={isSingleProvider} />
      ) : (
        <LoginMenu open={menuOpen && !pendingRegistration} onOpenChange={setMenuOpen} />
      )}
      {pendingRegistration && (
        <RegistrationDialog
          initialUsername={pendingRegistration.usernameSuggestion}
          initialFirstName={pendingRegistration.firstNameSuggestion}
          initialLastName={pendingRegistration.lastNameSuggestion}
          onClose={(useDifferentAccount) => {
            auth.cancelRegistration()
            setMenuOpen(useDifferentAccount)
          }}
        />
      )}
    </>
  )
}
