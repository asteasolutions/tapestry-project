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
 * - keeps the `annotationId` and `commentId` search params and the tabs of the panel in sync.
 */
export function useItemCommentsPaneSync(
  isItemCommentsPane: boolean,
  isOpenForSelectedItem: boolean,
  selectedItemId?: string,
) {
  const sidePaneType = useTapestryData('displaySidePane')?.type

  useSelectionSync(isItemCommentsPane, isOpenForSelectedItem, selectedItemId)
  useSearchParamSync(sidePaneType, selectedItemId)
}

function useSelectionSync(
  isItemCommentsPane: boolean,
  isOpenForSelectedItem: boolean,
  selectedItemId?: string,
) {
  const pendingAnnotation = useTapestryData('pendingAnnotation')
  const dispatch = useDispatch()

  // The panel shows the comments of the item it was opened for, so close it when no item is selected
  // (e.g. the selection was cleared or a rel was selected) or another item is selected.
  useEffect(() => {
    if (isItemCommentsPane && (!selectedItemId || !isOpenForSelectedItem)) {
      dispatch(setSidePane(null))
    }
  }, [isItemCommentsPane, isOpenForSelectedItem, selectedItemId, dispatch])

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
 * The URL search params point to a part of an item's comments:
 * - `focus=<itemId>&annotationId=<id>` to an annotation (inline comment), which the item highlights
 *   (see `useFocusedAnnotation` in the text item). `commentId` can also point to one of its comments;
 * - `focus=<itemId>&commentId=<id>` to a general comment of the item.
 * The comments list scrolls to the comment of `commentId` (see `Comment`).
 * This hook keeps them in sync with the "Inline" and "General" tabs of the panel:
 * - opening such a URL (a link, or back/forward navigation) opens the tab;
 * - closing the tab (closing the panel, switching to the other tab or selecting another item)
 *   removes `annotationId` and `commentId` from the URL, which also removes the highlight.
 * Links to discussion comments have no `focus` and are opened by `SidePane`.
 */
function useSearchParamSync(sidePaneType?: EditorSidePaneType, selectedItemId?: string) {
  const dispatch = useDispatch()
  const navigation = useNavigationState<TapestrySearchParams>()
  const navigationRef = usePropRef(navigation)
  const { annotationId, commentId, focus } = navigation.params

  // The tab the URL points to
  const linkedPaneType = annotationId
    ? EditorSidePaneType.ItemAnnotations
    : commentId && focus
      ? EditorSidePaneType.ItemComments
      : undefined
  const isLinkedPaneOpen = !!linkedPaneType && sidePaneType === linkedPaneType

  // The linked tab, if it was open the last time the effect ran. We react to the tab being opened
  // or closed, not to its current state: e.g. the panel must not reopen right after the user closes
  // it just because `annotationId` is still in the URL. It is the tab and not just whether it was
  // open, so that a link to the other tab of the same item still opens it.
  const openLinkedPaneTypeRef = useRef(isLinkedPaneOpen ? linkedPaneType : undefined)

  useEffect(() => {
    const wasLinkedPaneOpen = !!linkedPaneType && openLinkedPaneTypeRef.current === linkedPaneType
    openLinkedPaneTypeRef.current = isLinkedPaneOpen ? linkedPaneType : undefined

    if (!linkedPaneType) {
      return
    }

    const isLinkedItemSelected = !!focus && focus === selectedItemId

    if (wasLinkedPaneOpen && (!isLinkedPaneOpen || !isLinkedItemSelected)) {
      // The tab was closed or now shows another item: the annotation or comment is no longer focused
      const { params, locationState, setNavigationState } = navigationRef.current
      void setNavigationState(omit(params, 'annotationId', 'commentId'), { state: locationState })
    } else if (!wasLinkedPaneOpen && isLinkedItemSelected) {
      // The URL points to the comments of the selected item, but the tab is not open yet. This
      // happens when the user follows a link or opens a tapestry from one: the item gets selected
      // (from the `focus` param) after the page loads.
      dispatch(
        setSidePane(
          annotationId
            ? {
                type: EditorSidePaneType.ItemAnnotations,
                data: { annotationId, openedFromLink: true },
              }
            : { type: EditorSidePaneType.ItemComments, data: { openedFromLink: true } },
        ),
      )
    }
  }, [
    linkedPaneType,
    annotationId,
    focus,
    isLinkedPaneOpen,
    selectedItemId,
    navigationRef,
    dispatch,
  ])
}
