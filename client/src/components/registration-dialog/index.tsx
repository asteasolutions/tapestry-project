import { useState } from 'react'
import { uniqueId } from 'lodash-es'
import clsx from 'clsx'
import { useDebounced } from 'tapestry-core-client/src/components/lib/hooks/use-debounced'
import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { Icon } from 'tapestry-core-client/src/components/lib/icon/index'
import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal/index'
import { Input } from 'tapestry-core-client/src/components/lib/input/index'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { auth } from '../../auth'
import { resource } from '../../services/rest-resources'
import { getErrorMessage } from '../../errors'
import { trackEvent } from '../../services/analytics'
import styles from './styles.module.css'

const USE_CASES = [
  { title: 'Just exploring', description: 'Looking around to see what Tapestries can do' },
  {
    title: 'Teaching or learning',
    description: 'Assignments, class projects, research with students',
  },
  {
    title: 'A collection or archive',
    description: 'Sharing a library, museum or community archive',
  },
  {
    title: 'Personal research or creative work',
    description: 'Mapping ideas, sources and inspiration for a project',
  },
]

const USERNAME_REGEX = /^[a-zA-Z0-9_+.-]{1,25}$/

interface RegistrationDialogProps {
  initialUsername?: string
  initialFirstName?: string
  initialLastName?: string
  onClose: (useDifferentAccount: boolean) => unknown
}

interface FormDataState {
  username: string
  firstName: string
  lastName: string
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

  const { error, trigger, loading } = useAsyncAction(async ({ signal }) => {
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

  const username = useDebounced(formData.username.trim(), 300)
  const isValidUsername = USERNAME_REGEX.test(username)
  const { data: availability, loading: checkingUsername } = useAsync(
    async ({ signal }) =>
      isValidUsername
        ? resource('usernameAvailability').read({ id: username }, undefined, { signal })
        : undefined,
    [username, isValidUsername],
  )
  const isUsernameChecked = !checkingUsername && availability?.username === formData.username.trim()
  const usernameStatus = !formData.username.trim()
    ? undefined
    : !isValidUsername && username === formData.username.trim()
      ? 'invalid'
      : isUsernameChecked
        ? availability.available
          ? 'available'
          : 'taken'
        : undefined
  const usernameError =
    usernameStatus === 'taken'
      ? 'This username is already taken'
      : usernameStatus === 'invalid'
        ? 'Username can only include letters, digits, +, -, . and _ (up to 25 characters)'
        : getErrorMessage(error, 'username', {
            invalid: 'Username can only include letters, digits, +, -, . and _',
          })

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
              disabled: usernameStatus !== 'available',
            }
          : { onClick: trigger, text: 'Create account', loading }
      }
    >
      {step === 'details' ? (
        <form
          id={form}
          onSubmit={(e) => {
            e.preventDefault()
            setStep('use-case')
          }}
          className={styles.form}
        >
          <Input
            label={
              <span>
                <Text component="div" variant="bodySm" className={styles.label}>
                  Username
                </Text>
                <Text component="div" variant="bodySm" className={styles.secondaryText}>
                  Your username will become part of the URL for any tapestry you make.
                </Text>
              </span>
            }
            startAdornment={
              <Text className={styles.secondaryText}>{`${window.location.host}/u/`}</Text>
            }
            typography="body"
            value={formData.username}
            onChange={(e) => handleInputChange({ username: e.target.value })}
            className={clsx({ [styles.available]: usernameStatus === 'available' })}
            endAdornment={
              usernameStatus === 'available' ? (
                <Icon icon="check_circle" size={22} className={styles.availableIcon} />
              ) : usernameStatus === 'taken' || usernameStatus === 'invalid' ? (
                <Icon icon="cancel" size={22} className={styles.takenIcon} />
              ) : undefined
            }
            error={usernameError}
            name="username"
            autoFocus
          />
          <Text variant="bodyXs" className={styles.secondaryText}>
            Use letters, numbers and the characters + - . _
          </Text>
          <div className={styles.names}>
            <Input
              label={
                <Text variant="bodySm" className={styles.label}>
                  First name
                </Text>
              }
              typography="body"
              value={formData.firstName}
              onChange={(e) => handleInputChange({ firstName: e.target.value })}
              error={getErrorMessage(error, 'firstName')}
              name="firstName"
            />
            <Input
              label={
                <Text variant="bodySm" className={styles.label}>
                  Last name
                </Text>
              }
              typography="body"
              value={formData.lastName}
              onChange={(e) => handleInputChange({ lastName: e.target.value })}
              disabled={!formData.firstName.trim()}
              error={getErrorMessage(error, 'lastName')}
              name="lastName"
            />
          </div>
        </form>
      ) : (
        <div className={styles.useCase}>
          <div>
            <Text component="div" style={{ fontWeight: 600 }}>
              What would you like to do with Tapestries?
            </Text>
            <Text component="div" variant="bodyXs" className={styles.secondaryText}>
              Optional. It helps us suggest a good first step, and answers are only used in
              aggregate.
            </Text>
          </div>
          {USE_CASES.map(({ title, description }) => (
            <label key={title} className={styles.option}>
              <input
                type="radio"
                name="use-case"
                checked={useCase === title}
                onChange={() => setUseCase(title)}
              />
              <span>
                <Text component="div" variant="bodySm" className={styles.label}>
                  {title}
                </Text>
                <Text component="div" variant="bodyXs" className={styles.secondaryText}>
                  {description}
                </Text>
              </span>
            </label>
          ))}
        </div>
      )}
    </SimpleModal>
  )
}
