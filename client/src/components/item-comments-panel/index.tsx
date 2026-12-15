import { CSSProperties, useMemo, useState } from 'react'
import { IconButton } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { Rectangle } from 'tapestry-core/src/lib/geometry'
import { TapestryElementRef } from 'tapestry-core-client/src/view-model'
import { SUPPORTING_ANNOTATION_ITEM_TYPES } from 'tapestry-shared/src/utils'
import { useDispatch, useTapestryData } from '../../pages/tapestry/tapestry-providers'
import {
  EditableItemViewModel,
  EditorSidePaneType,
  FLOATING_SIDE_PANE_TYPES,
  FloatingSidePaneType,
} from '../../pages/tapestry/view-model'
import { setSidePane } from '../../pages/tapestry/view-model/store-commands/tapestry'
import { ItemCommentsPane } from '../item-comments-pane'
import styles from './styles.module.css'
import { useItemCommentsPaneSync } from './use-item-comments-pane-sync'
import { useItemCommentsPanelObstruction } from './use-item-comments-panel-obstruction'
import { useItemCommentsPanelFit } from './use-item-comments-panel-fit'

const PANEL_WIDTH = 440
const PANEL_HEIGHT = 580
// Distance between the item and the panel, in screen pixels
const ITEM_GAP = 16

export function isItemCommentsPaneType(
  type: EditorSidePaneType | undefined | null,
): type is FloatingSidePaneType {
  return type ? (FLOATING_SIDE_PANE_TYPES as readonly EditorSidePaneType[]).includes(type) : false
}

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

export function ItemCommentsPanel() {
  const { displaySidePane, interactiveElement } = useTapestryData([
    'displaySidePane',
    'interactiveElement',
  ])
  const itemId = interactiveElement?.modelType === 'item' ? interactiveElement.modelId : undefined
  const hasItem = !!useTapestryData(`items.${itemId ?? 'no-id'}`)

  const type = displaySidePane?.type
  const isItemCommentsPane = isItemCommentsPaneType(type)

  // This component is always mounted, so it also takes care of opening and closing the panel
  useItemCommentsPaneSync(isItemCommentsPane, itemId)

  if (!isItemCommentsPane || !itemId || !hasItem) {
    return null
  }

  return (
    <DockedPanel
      itemId={itemId}
      type={type}
      annotationId={
        displaySidePane?.type === EditorSidePaneType.ItemAnnotations
          ? displaySidePane.data?.annotationId
          : undefined
      }
    />
  )
}

interface DockedPanelProps {
  itemId: string
  type: FloatingSidePaneType
  annotationId?: string
}

/**
 * The panel is attached to the right edge of the item: it follows the item when the viewport is
 * panned or zoomed and when the item is moved, even if this takes it outside the visible area.
 */
function DockedPanel({ itemId, type, annotationId }: DockedPanelProps) {
  const dispatch = useDispatch()
  const { scale, translation } = useTapestryData('viewport.transform')
  const itemDto = useTapestryData(`items.${itemId}.dto`)!
  const itemBounds = new Rectangle(itemDto)

  // The panel is repositioned on every pan/zoom frame, so don't re-render its contents each time
  const content = useMemo(
    () => <ItemCommentsPane commentsPaneType={type} annotationId={annotationId} />,
    [type, annotationId],
  )

  const [element, setElem] = useState<HTMLElement | null>(null)

  useItemCommentsPanelFit({ element, itemDto })
  useItemCommentsPanelObstruction({ element })

  return (
    <aside
      className={styles.root}
      aria-label="Comments"
      ref={setElem}
      style={
        {
          '--left': `${translation.dx + itemBounds.right * scale + ITEM_GAP}px`,
          '--top': `${translation.dy + itemBounds.top * scale}px`,
          '--width': `${PANEL_WIDTH}px`,
          '--height': `${PANEL_HEIGHT}px`,
        } as CSSProperties
      }
    >
      <div className={styles.header}>
        <Text>Comments</Text>
        <IconButton
          icon="close"
          aria-label="Close comments"
          onClick={() => dispatch(setSidePane(null))}
          tooltip={{ side: 'bottom', children: 'Close' }}
        />
      </div>
      {content}
    </aside>
  )
}
