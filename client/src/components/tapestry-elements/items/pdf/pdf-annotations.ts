import type { PageViewport as PDFViewport, PDFDocumentProxy } from 'pdfjs-dist'
import { minBy, sortBy } from 'lodash-es'
import { Rectangle } from 'tapestry-core/src/lib/geometry'
import { PdfRegionDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'

export const PDF_PAGE_SELECTOR = '.react-pdf__Page'
export const PDF_TEXT_LAYER_SELECTOR = '.textLayer'

export interface PdfAnchor {
  pdfRegions: PdfRegionDto[]
  quote: string
}

const round = (n: number) => Math.round(n * 100) / 100

function chunkQuads(quadPoints: number[]) {
  const quads: number[][] = []
  for (let i = 0; i + 8 <= quadPoints.length; i += 8) {
    quads.push(quadPoints.slice(i, i + 8))
  }
  return quads
}

// Converts /QuadPoints (PDF user space) to rectangles in the page's viewport (CSS pixels).
export function quadPointsToDOMRects(quadPoints: number[], viewport: PDFViewport): Rectangle[] {
  return chunkQuads(quadPoints).map((quad) =>
    Rectangle.bounding(
      [0, 2, 4, 6].map((i) => {
        const [x, y] = viewport.convertToViewportPoint(quad[i], quad[i + 1]) as [number, number]
        return { x, y }
      }),
    ),
  )
}

// Orders PDF annotations by where they start: page first, then from the top of the page down.
export function sortByPdfPosition<T extends { pdfRegions?: PdfRegionDto[] | null }>(
  annotations: T[],
) {
  return sortBy(annotations, [
    (a) => a.pdfRegions?.[0]?.page ?? Number.MAX_SAFE_INTEGER,
    // PDF y grows upward, so a higher y means closer to the top of the page
    (a) => -Math.max(...(a.pdfRegions?.[0]?.quadPoints ?? []).filter((_, i) => i % 2 === 1)),
  ])
}

// Merges boxes that sit on the same line, so that each line of the selection becomes one quad.
function mergeLines(boxes: Rectangle[]) {
  const lines: Rectangle[] = []
  for (const box of sortBy(boxes, ['top', 'left'])) {
    const index = lines.findIndex((l) => {
      const overlap = Math.min(l.bottom, box.bottom) - Math.max(l.top, box.top)
      return overlap >= Math.min(l.height, box.height) / 2
    })
    if (index >= 0) {
      lines[index] = Rectangle.bounding([lines[index], box])
    } else {
      lines.push(box)
    }
  }
  return lines
}

function textNodesInRange(range: Range) {
  const root = range.commonAncestorContainer
  if (root instanceof Text) {
    return [root]
  }
  const nodes: Text[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (range.intersectsNode(node)) {
      nodes.push(node)
    }
  }
  return nodes
}

/**
 * Converts a DOM selection inside the PDF text layer to a PDF anchor.
 *
 * The boxes are taken from each text node separately (taking them from the whole range at once
 * returns the full page box when the selection crosses an element boundary) and merged per line.
 * A PDF annotation lives on exactly one page, so a selection across pages becomes one region per page.
 */
export async function selectionToPdfAnchor(
  selection: Selection,
  pdfDocument: PDFDocumentProxy,
): Promise<PdfAnchor | null> {
  const range = selection.getRangeAt(0)
  const boxesByPage = new Map<HTMLElement, Rectangle[]>()

  for (const node of textNodesInRange(range)) {
    const pageElement = node.parentElement
      ?.closest(PDF_TEXT_LAYER_SELECTOR)
      ?.closest<HTMLElement>(PDF_PAGE_SELECTOR)
    if (!pageElement) {
      continue
    }

    const start = node === range.startContainer ? range.startOffset : 0
    const end = node === range.endContainer ? range.endOffset : node.length
    if (start >= end) {
      continue
    }

    const subRange = document.createRange()
    subRange.setStart(node, start)
    subRange.setEnd(node, end)
    const rects = [...subRange.getClientRects()].filter((r) => r.width > 0 && r.height > 0)
    if (rects.length === 0) {
      continue
    }

    const boxes = boxesByPage.get(pageElement) ?? []
    boxesByPage.set(pageElement, boxes)
    boxes.push(...rects.map((r) => toLocalRect(r, pageElement)))
  }

  const pdfRegions: PdfRegionDto[] = []
  for (const [pageElement, boxes] of boxesByPage) {
    const pageNumber = Number(pageElement.dataset.pageNumber)
    const page = await pdfDocument.getPage(pageNumber)
    const viewport = page.getViewport({
      scale: pageElement.offsetWidth / page.getViewport({ scale: 1 }).width,
    })

    const quadPoints = mergeLines(boxes).flatMap((line) => {
      const [x1, y1] = viewport.convertToPdfPoint(line.left, line.top) as [number, number]
      const [x2, y2] = viewport.convertToPdfPoint(line.right, line.bottom) as [number, number]
      const [xMin, xMax] = [round(Math.min(x1, x2)), round(Math.max(x1, x2))]
      const [yMin, yMax] = [round(Math.min(y1, y2)), round(Math.max(y1, y2))]
      // upper-left, upper-right, lower-left, lower-right - the order Acrobat and pdf.js write
      return [xMin, yMax, xMax, yMax, xMin, yMin, xMax, yMin]
    })
    pdfRegions.push({ page: pageNumber, quadPoints })
  }

  if (pdfRegions.length === 0) {
    return null
  }

  const quote = selection.toString().replace(/\s+/g, ' ').trim().slice(0, 50)

  return { pdfRegions, quote }
}

// The canvas zoom is a CSS transform, so client rects are scaled. Brings one back to the element's
// own (unscaled) pixels, which is what the PDF viewport and absolutely positioned children work with.
export function toLocalRect(rect: DOMRect, element: HTMLElement) {
  const elementRect = element.getBoundingClientRect()
  const zoom = elementRect.width / element.offsetWidth
  return new Rectangle(
    (rect.left - elementRect.left) / zoom,
    (rect.top - elementRect.top) / zoom,
    rect.width / zoom,
    rect.height / zoom,
  )
}

// The topmost viewport offset of an annotation on its page, used to scroll it into view.
export function DOMTop(quadPoints: number[], viewport: PDFViewport) {
  return minBy(quadPointsToDOMRects(quadPoints, viewport), 'top')?.top ?? 0
}

// The client rect of the selection's end, used to place the selection menu next to it.
export function selectionEndRect(range: Range) {
  const end = range.cloneRange()
  end.collapse(false)
  const rect = end.getBoundingClientRect()
  return rect.height > 0 ? rect : range.getBoundingClientRect()
}
