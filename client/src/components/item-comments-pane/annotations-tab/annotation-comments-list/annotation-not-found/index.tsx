import { Text } from 'tapestry-core-client/src/components/lib/text'
import BrokenLink from '../../../../../assets/icons/broken-link.svg?react'
import styles from './styles.module.css'

export function AnnotationNotFound() {
  return (
    <div className={styles.root}>
      <div className={styles.icon}>
        <BrokenLink width={32} height={32} />
      </div>
      <Text variant="body" className={styles.title}>
        Missing annotation
      </Text>
      <Text variant="bodySm" component="p">
        Try selecting the item again. If it's still missing, it may have been deleted or copied from
        another text.
      </Text>
    </div>
  )
}
