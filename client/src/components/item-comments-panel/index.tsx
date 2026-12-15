import { CSSProperties, useEffect, useMemo, useState } from 'react'
import { IconButton } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { Rectangle } from 'tapestry-core/src/lib/geometry'
import { useDispatch, useTapestryData } from '../../pages/tapestry/tapestry-providers'
import {
  EditorSidePaneType,
  FLOATING_SIDE_PANE_TYPES,
  FloatingSidePaneType,
} from '../../pages/tapestry/view-model'
import { setSidePane } from '../../pages/tapestry/view-model/store-commands/tapestry'
import { focusItems } from '../../pages/tapestry/view-model/store-commands/viewport'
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

export function ItemCommentsPanel() {
  const { displaySidePane, interactiveElement } = useTapestryData([
    'displaySidePane',
    'interactiveElement',
  ])
  const itemId = interactiveElement?.modelType === 'item' ? interactiveElement.modelId : undefined
  const hasItem = !!useTapestryData(`items.${itemId ?? 'no-id'}`)

  const type = displaySidePane?.type
  const isItemCommentsPane = isItemCommentsPaneType(type)

  const [panelOwner, setPanelOwner] = useState({ displaySidePane, itemId })
  if (panelOwner.displaySidePane !== displaySidePane) {
    setPanelOwner({ displaySidePane, itemId })
  }
  const isOpenForSelectedItem =
    panelOwner.displaySidePane !== displaySidePane || panelOwner.itemId === itemId

  // This component is always mounted, so it also takes care of opening and closing the panel
  useItemCommentsPaneSync(isItemCommentsPane, isOpenForSelectedItem, itemId)

  if (!isItemCommentsPane || !isOpenForSelectedItem || !itemId || !hasItem) {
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
      openedFromLink={
        !!displaySidePane && 'data' in displaySidePane && !!displaySidePane.data?.openedFromLink
      }
    />
  )
}

interface DockedPanelProps {
  itemId: string
  type: FloatingSidePaneType
  annotationId?: string
  openedFromLink: boolean
}

/**
 * The panel is attached to the right edge of the item: it follows the item when the viewport is
 * panned or zoomed and when the item is moved, even if this takes it outside the visible area.
 */
function DockedPanel({ itemId, type, annotationId, openedFromLink }: DockedPanelProps) {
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

  useEffect(() => {
    if (element && openedFromLink) {
      dispatch(focusItems([itemId], { addToolbarPadding: true }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [element])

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
