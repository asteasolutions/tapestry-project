import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { DocumentCallback } from 'react-pdf/src/shared/types.js'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { useDispatch } from '../../../../../pages/tapestry/tapestry-providers'
import { EditorSidePaneType } from '../../../../../pages/tapestry/view-model'
import {
  setPendingAnnotation,
  setSidePane,
} from '../../../../../pages/tapestry/view-model/store-commands/tapestry'
import { focusItems } from '../../../../../pages/tapestry/view-model/store-commands/viewport'
import { selectionEndRect, selectionToPdfAnchor } from '../pdf-annotations'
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
  if (!itemElement.contains(range.commonAncestorContainer) || !start?.closest('.textLayer')) {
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
      // Positions inside the item are in unscaled pixels, while client rects include the canvas zoom
      const itemRect = element.getBoundingClientRect()
      const zoom = itemRect.width / element.offsetWidth
      const end = selectionEndRect(range)
      setPosition({
        left: (end.right - itemRect.left) / zoom,
        top: (end.bottom - itemRect.top) / zoom,
      })
    }

    document.addEventListener('selectionchange', update)
    // The selection moves with the PDF's scroll container
    element.addEventListener('scroll', update, true)
    return () => {
      document.removeEventListener('selectionchange', update)
      element.removeEventListener('scroll', update, true)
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
        icon="add_comment"
        aria-label="Comment on selection"
        variant="tertiary"
        className={styles.addCommentButton}
        onClick={async () => {
          const range = rangeRef.current
          const anchor = range && (await selectionToPdfAnchor(range, pdfDocument))
          if (!anchor) {
            return
          }
          window.getSelection()?.removeAllRanges()
          dispatch(
            setPendingAnnotation({
              itemId,
              annotationType: 'pdf',
              isHighlight: false,
              ...anchor,
            }),
            setSidePane(EditorSidePaneType.ItemAnnotations),
          )
          window.setTimeout(() => dispatch(focusItems([itemId])))
        }}
        tooltip={{ children: 'Comment on selection', side: 'bottom' }}
      >
        Comment
      </Button>
    </div>,
    itemElement,
  )
}
