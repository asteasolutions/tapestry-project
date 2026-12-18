import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { formatMediaTime } from 'tapestry-core/src/lib/string'
import { useSession } from '../../../../layouts/session'
import { useTapestryData } from '../../../../pages/tapestry/tapestry-providers'
import styles from './styles.module.css'

interface AnnotationToolbarProps {
  currentTime: number
  isCreatingPin: boolean
  onPin: () => void
  onComment: () => void
}

export function AnnotationToolbar({
  currentTime,
  isCreatingPin,
  onPin,
  onComment,
}: AnnotationToolbarProps) {
  const { user } = useSession()
  const isEdit = useTapestryData('interactionMode') === 'edit'

  if (!user || isEdit) {
    return null
  }

  return (
    <div className={styles.root}>
      <Text variant="bodySm" className={styles.time}>
        {formatMediaTime(currentTime)}
      </Text>
      <Button
        variant="tertiary"
        size="small"
        icon="keep"
        className={styles.action}
        disabled={isCreatingPin}
        onClick={onPin}
      >
        Pin
      </Button>
      <Button
        variant="tertiary"
        size="small"
        icon="add_comment"
        className={styles.action}
        onClick={onComment}
      >
        Comment
      </Button>
    </div>
  )
}
