import { CSSProperties, ReactNode } from 'react'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { IconButton } from 'tapestry-core-client/src/components/lib/buttons'
import { useDispatch, useTapestryData } from '../../../../pages/tapestry/tapestry-providers'
import {
  setInteractiveElement,
  setSidePane,
} from '../../../../pages/tapestry/view-model/store-commands/tapestry'
import { toggleInlineCommentsVisibility } from '../../../../pages/tapestry/view-model/store-commands/items'
import { COMMENT_INDICATOR_HEIGHT } from '../../../../stage/renderer/comments-indicator-container'
import { COMMENTS_INDICATOR_OFFSET } from '../../../../stage/renderer/item-renderer'
import { isItemCommentsPaneType } from '../../../item-comments-panel'
import { EditableItemViewModel, EditorSidePaneType } from '../../../../pages/tapestry/view-model'
import { TapestryElementRef } from 'tapestry-core-client/src/view-model'
import { SUPPORTING_ANNOTATION_ITEM_TYPES } from 'tapestry-shared/src/utils'
import styles from './styles.module.css'

export function determineItemCommentsPanel(
  item?: EditableItemViewModel,
  interactiveElement?: TapestryElementRef | null,
  currentSidePane?: EditorSidePaneType,
) {
  if (
    interactiveElement &&
    interactiveElement.modelId === item?.dto.id &&
    isItemCommentsPaneType(currentSidePane)
  ) {
    return null
  }

  if (
    item &&
    SUPPORTING_ANNOTATION_ITEM_TYPES.includes(item.dto.type) &&
    ((item.commentThread?.inlineCommentsCount ?? 0) > 0 || (item.commentThread?.size ?? 0) === 0)
  ) {
    return EditorSidePaneType.ItemAnnotations
  }

  return EditorSidePaneType.ItemComments
}

interface CommentsIndicatorProps {
  itemId: string
  children?: ReactNode
}

export function CommentsIndicator({ itemId, children }: CommentsIndicatorProps) {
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
      {children}
      <div className={styles.indicator}>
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
          {count === 0
            ? 'Comment'
            : isInteractive
              ? `${count} Comment${count === 1 ? '' : 's'}`
              : `${count}`}
        </Text>
        {hasInlineComments && (
          <IconButton
            className={styles.visibilityToggle}
            icon={inlineCommentsHidden ? 'visibility_off' : 'visibility'}
            aria-label={inlineCommentsHidden ? 'Show inline comments' : 'Hide inline comments'}
            onClick={() => dispatch(toggleInlineCommentsVisibility(itemId))}
          />
        )}
      </div>
    </div>
  )
}
