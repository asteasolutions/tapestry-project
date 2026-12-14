import { useState } from 'react'
import { uniqueId } from 'lodash-es'
import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal/index'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { auth } from '../../auth'
import { getErrorMessage } from '../../errors'
import { trackEvent } from '../../services/analytics'
import { DetailsStep, FormDataState } from './details-step'
import { UseCaseStep } from './use-case-step'
import styles from './styles.module.css'

const USERNAME_REGEX = /^[a-zA-Z0-9_+.-]{1,25}$/
const INVALID_USERNAME_MESSAGE =
  'Username can only include letters, digits, +, -, . and _ (up to 25 characters)'

function getUsernameError(username: string, submittedUsername?: string, submitError?: unknown) {
  if (username && !USERNAME_REGEX.test(username)) {
    return INVALID_USERNAME_MESSAGE
  }
  if (username !== submittedUsername) {
    return
  }
  return getErrorMessage(submitError, 'username', {
    invalid: INVALID_USERNAME_MESSAGE,
    'unique-violation': 'This username is already taken',
  })
}

interface RegistrationDialogProps {
  initialUsername?: string
  initialFirstName?: string
  initialLastName?: string
  onClose: (useDifferentAccount: boolean) => unknown
}

export function RegistrationDialog({
  initialUsername = '',
  initialFirstName = '',
  initialLastName = '',
  onClose,
}: RegistrationDialogProps) {
  const [form] = useState(() => uniqueId('form'))
  const [step, setStep] = useState<'details' | 'use-case'>('details')
  const [useCase, setUseCase] = useState<string>()
  const [formData, setFormData] = useState<FormDataState>({
    username: initialUsername,
    firstName: initialFirstName,
    lastName: initialLastName,
  })

  const [submittedUsername, setSubmittedUsername] = useState<string>()
  const { error, trigger, loading } = useAsyncAction(async ({ signal }) => {
    setSubmittedUsername(formData.username.trim())
    try {
      await auth.register(
        {
          username: formData.username.trim(),
          firstName: formData.firstName.trim() || undefined,
          lastName: formData.lastName.trim() || undefined,
        },
        signal,
      )
    } catch (e) {
      setStep('details')
      throw e
    }
    if (useCase) {
      trackEvent('Sign up use case', { useCase })
    }
  })

  const username = formData.username.trim()
  const isValidUsername = USERNAME_REGEX.test(username)
  const usernameError = getUsernameError(username, submittedUsername, error)

  const handleInputChange = (changes: Partial<FormDataState>) => {
    setFormData((prev) => {
      const updated = { ...prev, ...changes }

      if (changes.firstName !== undefined && !changes.firstName.trim()) {
        updated.lastName = ''
      }

      return updated
    })
  }

  const title = (
    <div>
      <Text variant="h6">Welcome to Tapestries</Text>
      <Text component="div" className={styles.secondaryText}>
        A space for thinking and sharing knowledge.
      </Text>
    </div>
  )

  return (
    <SimpleModal
      title={title}
      classes={{ root: styles.root }}
      onClose={() => onClose(false)}
      cancel={
        step === 'details'
          ? {
              onClick: () => onClose(true),
              text: 'Use a different account',
              variant: 'tertiary',
              className: styles.leftButton,
            }
          : {
              onClick: () => setStep('details'),
              text: 'Back',
              variant: 'tertiary',
              icon: 'chevron_left',
              className: styles.leftButton,
            }
      }
      confirm={
        step === 'details'
          ? {
              form,
              text: 'Next',
              icon: 'arrow_forward',
              className: styles.iconAfter,
              disabled: !isValidUsername,
            }
          : { onClick: trigger, text: 'Create account', loading }
      }
    >
      {step === 'details' ? (
        <DetailsStep
          formId={form}
          formData={formData}
          usernameError={usernameError}
          submitError={error}
          onChange={handleInputChange}
          onSubmit={() => setStep('use-case')}
        />
      ) : (
        <UseCaseStep value={useCase} onChange={setUseCase} />
      )}
    </SimpleModal>
  )
}
