import { useEffect } from 'react'
import { useDispatch } from '../../pages/tapestry/tapestry-providers'
import { focusItems } from '../../pages/tapestry/view-model/store-commands/viewport'

export interface UseItemCommentsPanelRefocusOptions<T extends HTMLElement> {
  element: T | null
  itemId: string
  refocusPanel: boolean
}

export function useItemCommentsPanelRefocus<T extends HTMLElement = HTMLDivElement>({
  element,
  itemId,
  refocusPanel,
}: UseItemCommentsPanelRefocusOptions<T>) {
  const dispatch = useDispatch()

  useEffect(() => {
    if (element && refocusPanel) {
      dispatch(focusItems([itemId], { addToolbarPadding: true }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [element])
}
