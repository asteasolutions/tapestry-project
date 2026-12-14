import clsx from 'clsx'
import styles from './styles.module.css'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { Text } from 'tapestry-core-client/src/components/lib/text'

interface HighlightQuoteProps {
  text: string
  className?: string
}

export function HighlightQuote({ text, className }: HighlightQuoteProps) {
  return (
    <Text component="div" variant="bodySm" className={clsx(styles.root, className)}>
      <Icon icon="format_ink_highlighter" size={16} />
      <span className={styles.label}>Highlight</span>
      <span className={styles.quote}>“{text}”</span>
    </Text>
  )
}
