import { CSSProperties } from 'react'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { useDispatch, useTapestryData } from '../../../../pages/tapestry/tapestry-providers'
import {
  setInteractiveElement,
  setSidePane,
} from '../../../../pages/tapestry/view-model/store-commands/tapestry'
import { toggleInlineCommentsVisibility } from '../../../../pages/tapestry/view-model/store-commands/items'
import { COMMENT_INDICATOR_HEIGHT } from '../../../../stage/renderer/comments-indicator-container'
import { COMMENTS_INDICATOR_OFFSET } from '../../../../stage/renderer/item-renderer'
import { determineItemCommentsPanel } from '../../../item-comments-panel'
import styles from './styles.module.css'

interface CommentsIndicatorProps {
  itemId: string
}

export function CommentsIndicator({ itemId }: CommentsIndicatorProps) {
  const dispatch = useDispatch()
  const item = useTapestryData(`items.${itemId}`)
  const { interactiveElement, displaySidePane } = useTapestryData([
    'interactiveElement',
    'displaySidePane',
  ])
  const viewportScale = useTapestryData('viewport.transform.scale')

  if (!item) {
    return null
  }

  const { commentThread, inlineCommentsHidden } = item
  const count = commentThread?.size ?? 0
  const isInteractive = interactiveElement?.modelId === itemId
  const hasInlineComments = (commentThread?.inlineCommentsCount ?? 0) > 0 && isInteractive

  return (
    <div
      className={styles.root}
      style={
        {
          '--indicator-scale': 1 / viewportScale,
          '--indicator-offset': `${COMMENTS_INDICATOR_OFFSET / viewportScale}px`,
          '--indicator-height': `${COMMENT_INDICATOR_HEIGHT}px`,
        } as CSSProperties
      }
      data-captures-pointer-events
    >
      <Text
        component="button"
        variant="bodySm"
        className={styles.button}
        onClick={() =>
          dispatch(
            setInteractiveElement({ modelType: 'item', modelId: itemId }),
            setSidePane(
              determineItemCommentsPanel(item, interactiveElement, displaySidePane?.type),
            ),
          )
        }
      >
        <Icon icon="chat_bubble" size={16} />
        {count === 0 ? 'Comment' : `${count} Comment${count === 1 ? '' : 's'}`}
      </Text>
      {hasInlineComments && (
        <button
          className={styles.button}
          aria-label={inlineCommentsHidden ? 'Show inline comments' : 'Hide inline comments'}
          onClick={() => dispatch(toggleInlineCommentsVisibility(itemId))}
        >
          <Icon icon={inlineCommentsHidden ? 'visibility_off' : 'visibility'} size={16} />
        </button>
      )}
    </div>
  )
}
