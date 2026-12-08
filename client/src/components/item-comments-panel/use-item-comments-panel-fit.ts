import { useEffect } from 'react'
import { getBoundingRectangle } from 'tapestry-core-client/src/lib/dom'
import { LinearTransform, mul, neg } from 'tapestry-core/src/lib/geometry'
import { useDispatch, useTapestryData } from '../../pages/tapestry/tapestry-providers'
import { transformViewport } from '../../pages/tapestry/view-model/store-commands/viewport'
import { clamp } from 'lodash'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import {
  COMMENTS_PANE_BOTTOM_MARGIN,
  COMMENTS_PANE_RIGHT_MARGIN,
} from './use-item-comments-panel-obstruction'

const MIN_ZOOM_OUT = 0.5

export interface UseItemCommentsPanelObstructionOptions<T extends HTMLElement> {
  element: T | null
  itemDto: ItemDto
}

// This brings the panel into view after opening it
export function useItemCommentsPanelFit<T extends HTMLElement = HTMLDivElement>({
  element,
  itemDto,
}: UseItemCommentsPanelObstructionOptions<T>) {
  const dispatch = useDispatch()
  const viewport = useTapestryData('viewport')
  const viewportSize = viewport.size

  useEffect(() => {
    const panelRect = getBoundingRectangle(element)

    if (
      !panelRect ||
      panelRect.left <= 0 ||
      (panelRect.right <= viewportSize.width && panelRect.bottom <= viewportSize.height)
    ) {
      return
    }

    const { translation, scale } = viewport.transform
    const viewportTapestryCoords = neg(mul(1 / scale, translation))

    // How large should the viewport rect be to see the whole panel without moving the left side of the viewport
    const zoomStep =
      panelRect.right > viewportSize.width
        ? clamp(
            MIN_ZOOM_OUT,
            (viewportSize.width - panelRect.width) / (panelRect.left + COMMENTS_PANE_RIGHT_MARGIN),
            1,
          )
        : 1

    const newScale = scale * zoomStep

    const newTransform: LinearTransform = {
      translation: {
        dx: viewportTapestryCoords.dx * -newScale,
        // Move the viewport down if the panel overflows vertically
        dy:
          Math.max(
            viewportTapestryCoords.dy,
            itemDto.position.y +
              (panelRect.height + COMMENTS_PANE_BOTTOM_MARGIN - viewportSize.height) / newScale,
          ) * -newScale,
      },
      scale: newScale,
    }

    dispatch((_, { store }) => {
      store.dispatch(transformViewport(newTransform, true))
    })

    // Viewport should be moved only when opening the new item comments panel
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [element, itemDto.id])
}
