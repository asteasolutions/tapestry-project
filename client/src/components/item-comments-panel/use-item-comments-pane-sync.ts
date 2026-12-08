import { omit } from 'lodash-es'
import { useEffect, useRef } from 'react'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { usePropRef } from 'tapestry-core-client/src/components/lib/hooks/use-prop-ref'
import { useDispatch, useTapestryData } from '../../pages/tapestry/tapestry-providers'
import { EditorSidePaneType, TapestrySearchParams } from '../../pages/tapestry/view-model'
import {
  setPendingAnnotation,
  setSidePane,
} from '../../pages/tapestry/view-model/store-commands/tapestry'

/**
 * Keeps the item comments panel consistent with the selection and the URL:
 * - closes the panel and drops the pending annotation when they no longer match the selected item;
 * - keeps the `annotationId` search param and the "Inline" tab of the panel in sync.
 */
export function useItemCommentsPaneSync(isItemCommentsPane: boolean, selectedItemId?: string) {
  const isAnnotationsPaneOpen =
    useTapestryData('displaySidePane')?.type === EditorSidePaneType.ItemAnnotations

  useSelectionSync(isItemCommentsPane, selectedItemId)
  useAnnotationSearchParamSync(isAnnotationsPaneOpen, selectedItemId)
}

function useSelectionSync(isItemCommentsPane: boolean, selectedItemId?: string) {
  const pendingAnnotation = useTapestryData('pendingAnnotation')
  const dispatch = useDispatch()

  // The panel shows the comments of the selected item, so close it when no item is selected
  // (e.g. the selection was cleared or a rel was selected).
  useEffect(() => {
    if (isItemCommentsPane && !selectedItemId) {
      dispatch(setSidePane(null))
    }
  }, [isItemCommentsPane, selectedItemId, dispatch])

  // A pending annotation is a text selection waiting for its first comment, which is typed in the
  // panel. Drop it once the panel is closed or another item is selected, so that its highlight
  // doesn't linger in the item.
  useEffect(() => {
    if (pendingAnnotation && (!isItemCommentsPane || pendingAnnotation.itemId !== selectedItemId)) {
      dispatch(setPendingAnnotation(null))
    }
  }, [pendingAnnotation, isItemCommentsPane, selectedItemId, dispatch])
}

/**
 * The URL search params `focus=<itemId>&annotationId=<id>` point to an annotation (inline comment)
 * of an item, and the item highlights it (see `useFocusedAnnotation` in the text item).
 * This hook keeps them in sync with the "Inline" tab of the panel:
 * - opening such a URL (an annotation link, or back/forward navigation) opens the tab;
 * - closing the tab (closing the panel, switching to the "General" tab or selecting another item)
 *   removes `annotationId` from the URL, which also removes the highlight.
 */
function useAnnotationSearchParamSync(isAnnotationsPaneOpen: boolean, selectedItemId?: string) {
  const dispatch = useDispatch()
  const navigation = useNavigationState<TapestrySearchParams>()
  const navigationRef = usePropRef(navigation)
  const { annotationId, focus } = navigation.params

  // Whether the "Inline" tab was open the last time the effect ran. We react to the tab being
  // opened or closed, not to its current state: e.g. the panel must not reopen right after the user
  // closes it just because `annotationId` is still in the URL.
  const wasAnnotationsPaneOpenRef = useRef(isAnnotationsPaneOpen)

  useEffect(() => {
    const wasAnnotationsPaneOpen = wasAnnotationsPaneOpenRef.current
    wasAnnotationsPaneOpenRef.current = isAnnotationsPaneOpen

    if (!annotationId) {
      return
    }

    const isAnnotatedItemSelected = !!focus && focus === selectedItemId

    if (wasAnnotationsPaneOpen && (!isAnnotationsPaneOpen || !isAnnotatedItemSelected)) {
      // The tab was closed or now shows another item: the annotation is no longer focused
      const { params, locationState, setNavigationState } = navigationRef.current
      void setNavigationState(omit(params, 'annotationId'), { state: locationState })
    } else if (!wasAnnotationsPaneOpen && isAnnotatedItemSelected) {
      // The URL points to an annotation of the selected item, but the tab is not open yet. This
      // happens when the user follows an annotation link or opens a tapestry from one: the item
      // gets selected (from the `focus` param) after the page loads.
      dispatch(setSidePane({ type: EditorSidePaneType.ItemAnnotations, data: { annotationId } }))
    }
  }, [annotationId, focus, isAnnotationsPaneOpen, selectedItemId, navigationRef, dispatch])
}
