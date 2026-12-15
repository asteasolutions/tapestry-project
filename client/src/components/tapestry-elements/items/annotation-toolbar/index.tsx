import { CSSProperties } from 'react'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { formatMediaTime } from 'tapestry-core/src/lib/string'
import { useDispatch, useTapestryData } from '../../../../pages/tapestry/tapestry-providers'
import { useSession } from '../../../../layouts/session'
import { EditorSidePaneType } from '../../../../pages/tapestry/view-model'
import { setSidePane } from '../../../../pages/tapestry/view-model/store-commands/tapestry'
import { toggleInlineCommentsVisibility } from '../../../../pages/tapestry/view-model/store-commands/items'
import { COMMENT_INDICATOR_HEIGHT } from '../../../../stage/renderer/comments-indicator-container'
import { COMMENTS_INDICATOR_OFFSET } from '../../../../stage/renderer/item-renderer'
import styles from './styles.module.css'

interface AnnotationToolbarProps {
  itemId: string
  currentTime: number
  isCreatingPin: boolean
  onPin: () => void
  onComment: () => void
}

export function AnnotationToolbar({
  itemId,
  currentTime,
  isCreatingPin,
  onPin,
  onComment,
}: AnnotationToolbarProps) {
  const dispatch = useDispatch()
  const { user } = useSession()
  const { interactiveElement, screenshotMode } = useTapestryData([
    'interactiveElement',
    'screenshotMode',
  ])
  const commentThread = useTapestryData(`items.${itemId}.commentThread`)
  const commentsCount = commentThread?.size ?? 0
  const hasInlineComments = (commentThread?.inlineCommentsCount ?? 0) > 0
  const annotationsHidden = useTapestryData(`items.${itemId}.inlineCommentsHidden`)
  const viewportScale = useTapestryData('viewport.transform.scale')

  if (interactiveElement?.modelId !== itemId || screenshotMode) {
    return null
  }

  return (
    <div
      className={styles.root}
      data-captures-pointer-events
      style={
        {
          '--indicator-scale': 1 / viewportScale,
          '--indicator-offset': `${COMMENTS_INDICATOR_OFFSET / viewportScale}px`,
          '--indicator-height': `${COMMENT_INDICATOR_HEIGHT}px`,
        } as CSSProperties
      }
    >
      {user && (
        <div className={styles.card}>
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
      )}
      {commentsCount > 0 && (
        <div className={styles.commentsIndicator}>
          <Text
            component="button"
            className={styles.indicatorButton}
            onClick={() => dispatch(setSidePane(EditorSidePaneType.ItemComments))}
          >
            <Icon icon="chat_bubble" size={16} />
            {commentsCount} Comment{commentsCount === 1 ? '' : 's'}
          </Text>
          {hasInlineComments && (
            <button
              className={styles.indicatorButton}
              aria-label={annotationsHidden ? 'Show inline comments' : 'Hide inline comments'}
              onClick={() => dispatch(toggleInlineCommentsVisibility(itemId))}
            >
              <Icon icon={annotationsHidden ? 'visibility_off' : 'visibility'} size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
