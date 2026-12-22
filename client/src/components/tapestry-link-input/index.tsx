import clsx from 'clsx'
import { ReactNode } from 'react'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { typographyClassName } from 'tapestry-core-client/src/theme/index'
import { Textarea } from '../textarea'
import styles from './styles.module.css'

interface TapestryLinkInputProps {
  label: ReactNode
  username: string
  value: string
  onChange: (value: string) => unknown
  error?: string
  name?: string
}

export function TapestryLinkInput({
  label,
  username,
  value,
  onChange,
  error,
  name,
}: TapestryLinkInputProps) {
  const prefix = `${window.location.host}/u/${username}/`

  return (
    <label className={styles.root}>
      {label}
      <div className={clsx(styles.field, typographyClassName('body'), { [styles.invalid]: error })}>
        <div className={styles.mirror} aria-hidden>
          <span className={styles.prefix}>{prefix}</span>
          {value}
        </div>
        <Textarea
          className={styles.textarea}
          typography="body"
          rows={1}
          name={name}
          value={prefix + value}
          onChange={(e) => {
            if (e.target.value.startsWith(prefix)) {
              onChange(e.target.value.slice(prefix.length).replace(/\s/g, ''))
            }
          }}
          onSelect={(e) => {
            const { selectionStart, selectionEnd } = e.currentTarget
            if (selectionStart < prefix.length) {
              e.currentTarget.setSelectionRange(
                prefix.length,
                Math.max(selectionEnd, prefix.length),
              )
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              e.currentTarget.form?.requestSubmit()
            }
          }}
        />
      </div>
      {error && (
        <Text variant="bodySm" textType="error">
          {error}
        </Text>
      )}
    </label>
  )
}
