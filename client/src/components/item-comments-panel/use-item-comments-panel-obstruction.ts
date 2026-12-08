import { useEffect, useState } from 'react'
import { getBoundingRectangle } from 'tapestry-core-client/src/lib/dom'
import { Rectangle } from 'tapestry-core/src/lib/geometry'
import {
  addViewportObstruction,
  removeViewportObstruction,
} from '../../pages/tapestry/view-model/store-commands/tapestry'
import { useDispatch, useTapestryData } from '../../pages/tapestry/tapestry-providers'

export const COMMENTS_PANE_RIGHT_MARGIN = 18
export const COMMENTS_PANE_BOTTOM_MARGIN = 16

export interface UseItemCommentsPanelObstructionOptions<T extends HTMLElement> {
  element: T | null
}

// This adds the panel obstruction to the viewModel as if it was attatched to the right side of the viewport
export function useItemCommentsPanelObstruction<T extends HTMLElement = HTMLDivElement>({
  element,
}: UseItemCommentsPanelObstructionOptions<T>) {
  const dispatch = useDispatch()
  const viewport = useTapestryData('viewport')
  const viewportSize = viewport.size

  const [id] = useState(() => crypto.randomUUID())

  useEffect(() => {
    const rect = getBoundingRectangle(element)

    if (rect) {
      // TODO: After mobile designs 0.9 will not be necessary
      const obstructedWidth = Math.min(
        0.9 * viewportSize.width,
        rect.width + COMMENTS_PANE_RIGHT_MARGIN,
      )
      dispatch(
        addViewportObstruction(id, {
          rect: new Rectangle(
            viewportSize.width - obstructedWidth,
            0,
            obstructedWidth,
            viewportSize.height,
          ),
          clear: { top: true, bottom: true, right: true },
        }),
      )
    }

    return () => {
      dispatch(removeViewportObstruction(id))
    }
  }, [dispatch, element, viewportSize, id])
}
