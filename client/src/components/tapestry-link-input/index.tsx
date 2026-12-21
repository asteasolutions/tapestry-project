import clsx from 'clsx'
import { ReactNode, useState } from 'react'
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
  const [prefixWidth, setPrefixWidth] = useState(0)

  return (
    <label className={styles.root}>
      {label}
      <div
        className={clsx(styles.field, typographyClassName('body'), { [styles.invalid]: error })}
        style={{ textIndent: prefixWidth }}
        data-value={value}
      >
        <Text
          ref={(el: HTMLSpanElement | null) => {
            if (el) setPrefixWidth(el.getBoundingClientRect().width)
          }}
          className={styles.prefix}
        >
          {`${window.location.host}/u/${username}/`}
        </Text>
        <Textarea
          className={styles.textarea}
          typography="body"
          rows={1}
          name={name}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\s/g, ''))}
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
