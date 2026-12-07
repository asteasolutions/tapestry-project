import clsx from 'clsx'
import { usePageContext } from 'react-pdf'
import { quadPointsToViewportRects } from '../pdf-annotations'
import styles from './styles.module.css'

// The part of an annotation on one page
export interface PdfAnnotationRegion {
  id: string
  quadPoints: number[]
}

export interface PdfAnnotationLayerProps {
  regions: PdfAnnotationRegion[]
  focusedAnnotationId?: string
  pendingQuadPoints?: number[]
}

// Draws the highlights of one PDF page. It must be rendered inside a react-pdf <Page>.
// The layer doesn't capture pointer events, so the text below stays selectable.
export function PdfAnnotationLayer({
  regions,
  focusedAnnotationId,
  pendingQuadPoints,
}: PdfAnnotationLayerProps) {
  const pageContext = usePageContext()
  if (!pageContext?.page) {
    return null
  }
  const { page, scale, rotate } = pageContext
  const viewport = page.getViewport({ scale, rotation: rotate })

  return (
    <div className={styles.root}>
      {regions.flatMap(({ id, quadPoints }) =>
        quadPointsToViewportRects(quadPoints, viewport).map((rect, i) => (
          <div
            key={`${id}-${i}`}
            data-annotation-id={id}
            className={clsx(styles.highlight, { [styles.focused]: id === focusedAnnotationId })}
            style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
          />
        )),
      )}
      {pendingQuadPoints &&
        quadPointsToViewportRects(pendingQuadPoints, viewport).map((rect, i) => (
          <div
            key={i}
            className={styles.pending}
            style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
          />
        ))}
    </div>
  )
}
