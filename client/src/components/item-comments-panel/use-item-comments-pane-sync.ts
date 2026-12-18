import { isEqual, omit } from 'lodash-es'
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
 * - keeps the `annotationId` and `commentId` search params in sync with the pane they point to. This
 *   includes links to discussion comments, so that a single place decides which pane a link opens.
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
 * The URL search params point to a comment:
 * - `focus=<itemId>&annotationId=<id>` to an annotation (inline comment), which the item highlights
 *   (see `useFocusedAnnotation` in the text item). `commentId` can also point to one of its comments;
 * - `focus=<itemId>&commentId=<id>` to a general comment of the item;
 * - `commentId=<id>` without `focus` to a discussion comment.
 * The comments list scrolls to the comment of `commentId` (see `Comment`).
 * This hook keeps them in sync with the "Inline" and "General" tabs of the panel and the discussion:
 * - opening such a URL (a link, or back/forward navigation) opens the pane;
 * - closing the pane (or switching to another one, or selecting another item in case of a tab)
 *   removes `annotationId` and `commentId` from the URL, which also removes the highlight.
 */
function useSearchParamSync(sidePaneType?: EditorSidePaneType, selectedItemId?: string) {
  const dispatch = useDispatch()
  const navigation = useNavigationState<TapestrySearchParams>()
  const navigationRef = usePropRef(navigation)
  const { annotationId, commentId, focus } = navigation.params

  // The pane the URL points to
  const linkedPaneType = annotationId
    ? EditorSidePaneType.ItemAnnotations
    : commentId
      ? focus
        ? EditorSidePaneType.ItemComments
        : EditorSidePaneType.Discussion
      : undefined
  const isLinkedPaneOpen = !!linkedPaneType && sidePaneType === linkedPaneType

  // The linked pane, if it was open the last time the effect ran. We react to the pane being opened
  // or closed, not to its current state: e.g. the panel must not reopen right after the user closes
  // it just because `annotationId` is still in the URL. It is the pane and not just whether it was
  // open, so that a link to the other tab of the same item still opens it.
  const openLinkedPaneTypeRef = useRef(isLinkedPaneOpen ? linkedPaneType : undefined)

  useEffect(() => {
    const wasLinkedPaneOpen = !!linkedPaneType && openLinkedPaneTypeRef.current === linkedPaneType
    openLinkedPaneTypeRef.current = isLinkedPaneOpen ? linkedPaneType : undefined

    if (!linkedPaneType) {
      return
    }

    // The discussion doesn't belong to an item, so it doesn't depend on the selection
    const isLinkedTargetReady =
      linkedPaneType === EditorSidePaneType.Discussion || (!!focus && focus === selectedItemId)

    if (wasLinkedPaneOpen && (!isLinkedPaneOpen || !isLinkedTargetReady)) {
      // The pane was closed or now shows another item: the annotation or comment is no longer focused
      const { params, locationState, setNavigationState } = navigationRef.current
      // A click on a highlight changes the URL and the pane together, but the pane may be rendered
      // first. Don't overwrite the new URL with the old params.
      if (!isEqual(Object.fromEntries(new URLSearchParams(window.location.search)), params)) {
        return
      }
      void setNavigationState(omit(params, 'annotationId', 'commentId'), { state: locationState })
    } else if (!wasLinkedPaneOpen && isLinkedTargetReady) {
      // The URL points to the discussion or to the comments of the selected item, but the pane is not
      // open yet. This happens when the user follows a link or opens a tapestry from one: the item
      // gets selected (from the `focus` param) after the page loads.
      dispatch(
        setSidePane(
          annotationId
            ? {
                type: EditorSidePaneType.ItemAnnotations,
                data: { annotationId, openedFromLink: true },
              }
            : linkedPaneType === EditorSidePaneType.ItemComments
              ? { type: linkedPaneType, data: { openedFromLink: true } }
              : { type: EditorSidePaneType.Discussion },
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
