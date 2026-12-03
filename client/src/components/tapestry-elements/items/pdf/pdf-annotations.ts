import type { PageViewport, PDFDocumentProxy } from 'pdfjs-dist'
import { minBy, sortBy } from 'lodash-es'
import { PdfRegionDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'

export const PDF_PAGE_SELECTOR = '.react-pdf__Page'
const PDF_TEXT_LAYER_SELECTOR = '.textLayer'

export interface PdfAnchor {
  pdfRegions: PdfRegionDto[]
  quote: string
}

export interface ViewportRect {
  left: number
  top: number
  width: number
  height: number
}

interface Box {
  left: number
  top: number
  right: number
  bottom: number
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
export function quadPointsToViewportRects(
  quadPoints: number[],
  viewport: PageViewport,
): ViewportRect[] {
  return chunkQuads(quadPoints).map((quad) => {
    const xs = [quad[0], quad[2], quad[4], quad[6]]
    const ys = [quad[1], quad[3], quad[5], quad[7]]
    const [x1, y1, x2, y2] = viewport.convertToViewportRectangle([
      Math.min(...xs),
      Math.min(...ys),
      Math.max(...xs),
      Math.max(...ys),
    ]) as [number, number, number, number]

    return {
      left: Math.min(x1, x2),
      top: Math.min(y1, y2),
      width: Math.abs(x2 - x1),
      height: Math.abs(y2 - y1),
    }
  })
}

// Orders PDF annotations by where they start: page first, then from the top of the page down.
export function sortByPdfPosition<T extends { pdfRegions?: PdfRegionDto[] | null }>(
  annotations: T[],
) {
  return sortBy(annotations, [
    (a) => a.pdfRegions?.[0]?.page ?? Number.MAX_SAFE_INTEGER,
    // PDF y grows upward, so a higher y means closer to the top of the page
    (a) =>
      -Math.max(
        ...chunkQuads(a.pdfRegions?.[0]?.quadPoints ?? []).flatMap((q) => [q[1], q[3], q[5], q[7]]),
      ),
  ])
}

// Merges boxes that sit on the same line, so that each line of the selection becomes one quad.
function mergeLines(boxes: Box[]) {
  const lines: Box[] = []
  for (const box of sortBy(boxes, ['top', 'left'])) {
    const line = lines.find((l) => {
      const overlap = Math.min(l.bottom, box.bottom) - Math.max(l.top, box.top)
      return overlap >= Math.min(l.bottom - l.top, box.bottom - box.top) / 2
    })
    if (line) {
      line.left = Math.min(line.left, box.left)
      line.top = Math.min(line.top, box.top)
      line.right = Math.max(line.right, box.right)
      line.bottom = Math.max(line.bottom, box.bottom)
    } else {
      lines.push({ ...box })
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
  range: Range,
  pdfDocument: PDFDocumentProxy,
): Promise<PdfAnchor | null> {
  const boxesByPage = new Map<HTMLElement, Box[]>()
  const pieces: { text: string; top: number; height: number }[] = []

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

    // The canvas zoom is a CSS transform, so client rects are scaled. Bring them back to the
    // page's own (unscaled) pixels, which is what the PDF viewport works with.
    const pageRect = pageElement.getBoundingClientRect()
    const zoom = pageRect.width / pageElement.offsetWidth
    const nodeBoxes = rects.map((r) => ({
      left: (r.left - pageRect.left) / zoom,
      top: (r.top - pageRect.top) / zoom,
      right: (r.right - pageRect.left) / zoom,
      bottom: (r.bottom - pageRect.top) / zoom,
    }))
    const boxes = boxesByPage.get(pageElement) ?? []
    boxesByPage.set(pageElement, boxes)
    boxes.push(...nodeBoxes)
    pieces.push({
      text: node.data.slice(start, end),
      top: rects[0].top,
      height: rects[0].height,
    })
  }

  const pdfRegions: PdfRegionDto[] = []
  for (const [pageElement, boxes] of boxesByPage) {
    const pageNumber = Number(pageElement.dataset.pageNumber)
    if (!pageNumber) {
      continue
    }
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

  const quote = pieces
    .map(({ text, top, height }, i) =>
      i > 0 && Math.abs(top - pieces[i - 1].top) > height / 2 ? ` ${text}` : text,
    )
    .join('')
    .replace(/\s+/g, ' ')
    .trim()

  return { pdfRegions: sortBy(pdfRegions, 'page'), quote }
}

// The topmost viewport offset of an annotation on its page, used to scroll it into view.
export function viewportTop(quadPoints: number[], viewport: PageViewport) {
  return minBy(quadPointsToViewportRects(quadPoints, viewport), 'top')?.top ?? 0
}

// The client rect of the selection's end, used to place the selection menu next to it.
export function selectionEndRect(range: Range) {
  const end = range.cloneRange()
  end.collapse(false)
  const rect = end.getBoundingClientRect()
  return rect.height > 0 ? rect : range.getBoundingClientRect()
}
