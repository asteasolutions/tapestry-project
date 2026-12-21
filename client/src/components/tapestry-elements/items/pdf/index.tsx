import { groupBy, omit } from 'lodash-es'
import { memo, useEffect, useRef, useState } from 'react'
import { DocumentCallback } from 'react-pdf/src/shared/types.js'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { PdfPageSelector } from 'tapestry-core-client/src/components/tapestry/items/pdf/page-selector'
import {
  PdfItemViewer,
  PdfViewerApi,
} from 'tapestry-core-client/src/components/tapestry/items/pdf/viewer'
import { usePropRef } from 'tapestry-core-client/src/components/lib/hooks/use-prop-ref'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { PdfItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { TapestryItemProps } from '..'
import { useDispatch, useTapestryData } from '../../../../pages/tapestry/tapestry-providers'
import { updateItem } from '../../../../pages/tapestry/view-model/store-commands/items'
import {
  setPendingAnnotation,
  setSidePane,
} from '../../../../pages/tapestry/view-model/store-commands/tapestry'
import { EditorSidePaneType, TapestrySearchParams } from '../../../../pages/tapestry/view-model'
import { useSession } from '../../../../layouts/session'
import { PdfAnnotationLayer, PdfAnnotationRegion } from './pdf-annotation-layer'
import { PdfAnnotationMenu } from './pdf-annotation-menu'
import { PDF_PAGE_SELECTOR, DOMTop } from './pdf-annotations'
import { buildToolbarMenu, ItemToolbarMenuItem } from '../../item-toolbar'
import { PdfShareMenu, shareMenu } from '../../item-toolbar/share-menu'
import { useItemToolbar } from '../../item-toolbar/use-item-toolbar'
import { TapestryItem } from '../tapestry-item'
import { useFocusedItemAnnotation } from '../../../../hooks/use-focused-item-annotation'
import { Rectangle } from 'tapestry-core/src/lib/geometry'
import { toPoint } from 'tapestry-core-client/src/lib/dom'
import { isMobile } from 'tapestry-core-client/src/lib/user-agent'
import styles from './styles.module.css'

export const PdfItem = memo(({ id }: TapestryItemProps) => {
  const pdfApi = useRef<PdfViewerApi>(null)
  const [pdfDocument, setPDFDocument] = useState<DocumentCallback | null>(null)
  const [page, setPage] = useState(0)

  const dto = useTapestryData(`items.${id}.dto`) as PdfItemDto
  const dispatch = useDispatch()

  const isEdit = useTapestryData('interactionMode') === 'edit'
  const { interactiveElement, pendingAnnotation, screenshotMode } = useTapestryData([
    'interactiveElement',
    'pendingAnnotation',
    'screenshotMode',
  ])
  const isInteractive = interactiveElement?.modelId === id
  const annotationsHidden = useTapestryData(`items.${id}.inlineCommentsHidden`)
  const { user } = useSession()

  // Loaded with the item when it becomes interactive (see TapestryItem)
  const annotations = dto.annotations
  // An annotation across several pages has one region per page
  const regionsByPage: Partial<Record<number, PdfAnnotationRegion[]>> = groupBy(
    annotations?.flatMap(({ id, pdfRegions }) =>
      (pdfRegions ?? []).map(({ page, quadPoints }) => ({ id, page, quadPoints })),
    ),
    'page',
  )

  const pendingPdfAnnotation =
    pendingAnnotation?.itemId === id && pendingAnnotation.annotationType === 'pdf'
      ? pendingAnnotation
      : undefined

  const { params, locationState, setNavigationState } = useNavigationState<TapestrySearchParams>()
  const {
    focusedAnnotationId,
    focusedAnnotation,
    navigationTimestamp: timestamp,
  } = useFocusedItemAnnotation(id)

  const scrolledTo = useRef<{ timestamp?: number; annotationId?: string }>({})

  useEffect(() => {
    // Scroll to annotation's start
    const { page, quadPoints } = focusedAnnotation?.pdfRegions?.[0] ?? {}
    // Scroll only when the navigation or the focused annotation changes, not when the item is resized
    if (
      !pdfDocument ||
      !page ||
      !quadPoints ||
      (scrolledTo.current.timestamp === timestamp &&
        scrolledTo.current.annotationId === focusedAnnotationId)
    ) {
      return
    }
    scrolledTo.current = { timestamp, annotationId: focusedAnnotationId }
    let cancelled = false
    void pdfDocument.getPage(page).then((pdfPage) => {
      if (cancelled) {
        return
      }
      const viewport = pdfPage.getViewport({
        scale: dto.size.width / pdfPage.getViewport({ scale: 1 }).width,
      })
      // Leave some space above the passage
      pdfApi.current?.navigateToPage(page - 1, 'smooth', DOMTop(quadPoints, viewport) - 40)
    })
    // TODO: consider extending the logic in useAsync to support cancelation
    return () => {
      cancelled = true
    }
  }, [focusedAnnotation, focusedAnnotationId, pdfDocument, dto.size.width, timestamp])

  // Called on a click on a page that doesn't select text. `annotationId` is the clicked highlight, if any.
  const onPageClickRef = usePropRef((annotationId: string | null) => {
    if (pendingPdfAnnotation) {
      dispatch(setPendingAnnotation(null))
    }
    if (annotationId) {
      void setNavigationState({ focus: id, annotationId })
      dispatch(setSidePane({ type: EditorSidePaneType.ItemAnnotations, data: { annotationId } }))
    } else if (params.annotationId) {
      void setNavigationState(omit(params, 'annotationId', 'commentId'), { state: locationState })
    }
  })

  // The highlight layers don't capture pointer events, so the text below stays selectable. Clicks on
  // highlights are detected by hit-testing instead.
  useEffect(() => {
    const element = document.querySelector<HTMLElement>(`[data-model-id="${id}"]`)
    if (!element) {
      return
    }
    const onClick = (e: MouseEvent) => {
      if (
        !(e.target as Element).closest(PDF_PAGE_SELECTOR) ||
        !window.getSelection()?.isCollapsed
      ) {
        return
      }
      const point = new Rectangle(toPoint(e), { width: 0, height: 0 })
      const hit = [...element.querySelectorAll<HTMLElement>('[data-annotation-id]')].find((el) => {
        const { x, y, width, height } = el.getBoundingClientRect()
        return new Rectangle(x, y, width, height).contains(point)
      })
      onPageClickRef.current(hit?.dataset.annotationId ?? null)
    }
    element.addEventListener('click', onClick)
    return () => element.removeEventListener('click', onClick)
  }, [id, onPageClickRef])

  const { toolbar } = useItemToolbar(id, {
    items: (ctrls) => {
      const pageSelector: ItemToolbarMenuItem[] = pdfDocument
        ? [
            <PdfPageSelector
              total={pdfDocument.numPages}
              page={page + 1}
              onChange={(newPage) => pdfApi.current?.navigateToPage(newPage - 1)}
              showTotal
            />,
            'separator',
          ]
        : []

      const controls = buildToolbarMenu({
        dto,
        isEdit,
        share:
          pdfDocument &&
          shareMenu({
            selectSubmenu: (id) => ctrls.selectSubmenu(id, true),
            selectedSubmenu: ctrls.selectedSubmenu,
            menu: (
              <PdfShareMenu item={dto} totalPages={pdfDocument.numPages} currentPage={page + 1} />
            ),
          }),
        omit: { share: !pdfDocument },
      })

      return [...pageSelector, ...controls]
    },
    moreMenuItems: pdfDocument
      ? [
          <div className={styles.defaultPageSelector}>
            <Text variant="bodySm">Set default page</Text>
            <PdfPageSelector
              total={pdfDocument.numPages}
              page={dto.defaultPage ?? 1}
              onChange={(page) => dispatch(updateItem(dto.id, { dto: { defaultPage: page } }))}
              showTotal={false}
            />
          </div>,
        ]
      : undefined,
  })

  return (
    <TapestryItem id={id} halo={toolbar}>
      <PdfItemViewer
        id={id}
        onPageChanged={setPage}
        onDocumentLoaded={setPDFDocument}
        apiRef={pdfApi}
        renderPageOverlay={(pageNumber) =>
          !screenshotMode &&
          !isMobile && (
            <PdfAnnotationLayer
              regions={annotationsHidden ? [] : (regionsByPage[pageNumber] ?? [])}
              focusedAnnotationId={focusedAnnotationId}
              pendingQuadPoints={
                pendingPdfAnnotation?.pdfRegions.find((r) => r.page === pageNumber)?.quadPoints
              }
            />
          )
        }
      />
      {!isMobile && !isEdit && isInteractive && user && pdfDocument && (
        <PdfAnnotationMenu itemId={id} pdfDocument={pdfDocument} />
      )}
    </TapestryItem>
  )
})
