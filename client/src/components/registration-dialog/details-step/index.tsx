import { Icon } from 'tapestry-core-client/src/components/lib/icon/index'
import { Input } from 'tapestry-core-client/src/components/lib/input/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { getErrorMessage } from '../../../errors'
import styles from './styles.module.css'

export interface FormDataState {
  username: string
  firstName: string
  lastName: string
}

interface DetailsStepProps {
  formId: string
  formData: FormDataState
  usernameError?: string
  submitError: unknown
  onChange: (changes: Partial<FormDataState>) => void
  onSubmit: () => void
}

export function DetailsStep({
  formId,
  formData,
  usernameError,
  submitError,
  onChange,
  onSubmit,
}: DetailsStepProps) {
  return (
    <form
      id={formId}
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      className={styles.root}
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
        onChange={(e) => onChange({ username: e.target.value })}
        endAdornment={
          usernameError ? <Icon icon="cancel" size={22} className={styles.takenIcon} /> : undefined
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
          onChange={(e) => onChange({ firstName: e.target.value })}
          error={getErrorMessage(submitError, 'firstName')}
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
          onChange={(e) => onChange({ lastName: e.target.value })}
          disabled={!formData.firstName.trim()}
          error={getErrorMessage(submitError, 'lastName')}
          name="lastName"
        />
      </div>
    </form>
  )
}
