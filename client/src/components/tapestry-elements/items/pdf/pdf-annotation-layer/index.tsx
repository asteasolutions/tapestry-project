import clsx from 'clsx'
import type { PageViewport } from 'pdfjs-dist'
import { useEffect, useRef } from 'react'
import { usePropRef } from 'tapestry-core-client/src/components/lib/hooks/use-prop-ref'
import { quadPointsToViewportRects } from '../pdf-annotations'
import styles from './styles.module.css'

// The part of an annotation on one page
export interface PdfAnnotationRegion {
  id: string
  quadPoints: number[]
}

export interface PdfAnnotationLayerProps {
  viewport: PageViewport
  regions: PdfAnnotationRegion[]
  focusedAnnotationId?: string
  pendingQuadPoints?: number[]
  // Called on a click on the page that doesn't select text. `annotationId` is the clicked highlight, if any.
  onPageClick: (annotationId: string | null) => void
}

// Draws the highlights of one PDF page.

export function PdfAnnotationLayer({
  viewport,
  regions,
  focusedAnnotationId,
  pendingQuadPoints,
  onPageClick,
}: PdfAnnotationLayerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const onPageClickRef = usePropRef(onPageClick)

  // The layer doesn't capture pointer events, so the text below stays selectable. Clicks on
  // highlights are detected by hit-testing on the page instead.
  useEffect(() => {
    const layer = ref.current
    const page = layer?.parentElement
    if (!layer || !page) {
      return
    }

    const onClick = (e: MouseEvent) => {
      if (!window.getSelection()?.isCollapsed) {
        return
      }
      const hit = [...layer.querySelectorAll<HTMLElement>('[data-annotation-id]')].find((el) => {
        const r = el.getBoundingClientRect()
        return (
          e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
        )
      })
      onPageClickRef.current(hit?.dataset.annotationId ?? null)
    }

    page.addEventListener('click', onClick)
    return () => page.removeEventListener('click', onClick)
  }, [onPageClickRef])

  return (
    <div ref={ref} className={styles.root}>
      {regions.flatMap(({ id, quadPoints }) =>
        quadPointsToViewportRects(quadPoints, viewport).map((rect, i) => (
          <div
            key={`${id}-${i}`}
            data-annotation-id={id}
            className={clsx(styles.highlight, { [styles.focused]: id === focusedAnnotationId })}
            style={rect}
          />
        )),
      )}
      {pendingQuadPoints &&
        quadPointsToViewportRects(pendingQuadPoints, viewport).map((rect, i) => (
          <div key={i} className={styles.pending} style={rect} />
        ))}
    </div>
  )
}
