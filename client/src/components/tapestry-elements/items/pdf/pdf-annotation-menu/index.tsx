import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { DocumentCallback } from 'react-pdf/src/shared/types.js'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import {
  useDispatch,
  useTapestryDataSyncCommands,
} from '../../../../../pages/tapestry/tapestry-providers'
import { EditorSidePaneType } from '../../../../../pages/tapestry/view-model'
import {
  setPendingAnnotation,
  setSidePane,
  setSnackbar,
} from '../../../../../pages/tapestry/view-model/store-commands/tapestry'
import { resource } from '../../../../../services/rest-resources'
import {
  PDF_TEXT_LAYER_SELECTOR,
  selectionEndRect,
  selectionToPdfAnchor,
  toLocalRect,
} from '../pdf-annotations'
import styles from './styles.module.css'

interface MenuPosition {
  left: number
  top: number
}

function getSelectionInItem(itemElement: HTMLElement) {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return null
  }
  const range = selection.getRangeAt(0)
  const start =
    range.startContainer instanceof Element
      ? range.startContainer
      : range.startContainer.parentElement
  if (
    !itemElement.contains(range.commonAncestorContainer) ||
    !start?.closest(PDF_TEXT_LAYER_SELECTOR)
  ) {
    return null
  }
  return range
}

export interface PdfAnnotationMenuProps {
  itemId: string
  pdfDocument: DocumentCallback
}

export function PdfAnnotationMenu({ itemId, pdfDocument }: PdfAnnotationMenuProps) {
  const dispatch = useDispatch()
  const [itemElement, setItemElement] = useState<HTMLElement | null>(null)
  const [position, setPosition] = useState<MenuPosition | null>(null)
  const rangeRef = useRef<Range | null>(null)
  const { reload, reloadCommentThreads } = useTapestryDataSyncCommands()

  const getSelectionAnchor = async () => {
    const selection = window.getSelection()
    const anchor =
      selection && rangeRef.current && (await selectionToPdfAnchor(selection, pdfDocument))
    if (anchor) {
      window.getSelection()?.removeAllRanges()
    }
    return anchor
  }

  const { trigger: createHighlight } = useAsyncAction(async ({ signal }) => {
    const anchor = await getSelectionAnchor()
    if (!anchor) {
      return
    }
    try {
      const { id: annotationId } = await resource('annotations').create(
        { itemId, annotationType: 'pdf', isHighlight: true, ...anchor },
        undefined,
        { signal },
      )
      reloadCommentThreads()
      await new Promise((res) => reload({ items: [itemId] }, undefined, () => res(true)))
      dispatch(setSidePane({ type: EditorSidePaneType.ItemAnnotations, data: { annotationId } }))
    } catch {
      dispatch(setSnackbar({ content: 'Error while creating highlight', variant: 'error' }))
    }
  })

  useEffect(() => {
    const element = document.querySelector<HTMLElement>(`[data-model-id="${itemId}"]`)
    setItemElement(element)
    if (!element) {
      return
    }

    const update = () => {
      const range = getSelectionInItem(element)
      rangeRef.current = range
      if (!range) {
        setPosition(null)
        return
      }
      const end = toLocalRect(selectionEndRect(range), element)
      setPosition({ left: end.right, top: end.bottom })
    }

    document.addEventListener('selectionchange', update)
    return () => {
      document.removeEventListener('selectionchange', update)
    }
  }, [itemId])

  if (!itemElement || !position) {
    return null
  }

  return createPortal(
    <div
      className={styles.root}
      data-captures-pointer-events
      style={position}
      // Keeps the text selection when the button is pressed
      onMouseDown={(e) => e.preventDefault()}
    >
      <Button
        icon="format_ink_highlighter"
        aria-label="Highlight selection"
        variant="tertiary"
        className={styles.addCommentButton}
        onClick={() => void createHighlight()}
        tooltip={{ children: 'Highlight selection', side: 'bottom' }}
      >
        Highlight
      </Button>
      <Button
        icon="add_comment"
        aria-label="Comment on selection"
        variant="tertiary"
        className={styles.addCommentButton}
        onClick={async () => {
          const anchor = await getSelectionAnchor()
          if (!anchor) {
            return
          }
          dispatch(
            setPendingAnnotation({
              itemId,
              annotationType: 'pdf',
              isHighlight: false,
              ...anchor,
            }),
            setSidePane(EditorSidePaneType.ItemAnnotations),
          )
        }}
        tooltip={{ children: 'Comment on selection', side: 'bottom' }}
      >
        Comment
      </Button>
    </div>,
    itemElement,
  )
}
