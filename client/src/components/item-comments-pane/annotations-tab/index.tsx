import { useMemo } from 'react'
import { EditableItemViewModel, EditorSidePaneType } from '../../../pages/tapestry/view-model'
import { arrayToIdMap } from 'tapestry-core/src/utils'
import { ANNOTATION_EXTENSION_ID_ATTR } from 'tapestry-core/src/tiptap/annotation-extension'
import { sortBy } from 'lodash-es'
import { LoadingLogoIcon } from '../../loading-logo-icon'
import { AnnotationsList } from './annotations-list'
import { AnnotationCommentsList } from './annotation-comments-list'
import {
  useDispatch,
  useTapestryDataSyncCommands,
} from '../../../pages/tapestry/tapestry-providers'
import { setSidePane } from '../../../pages/tapestry/view-model/store-commands/tapestry'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { useFocusElement } from 'tapestry-core-client/src/components/tapestry/hooks/use-focus-element'
import { usePropRef } from 'tapestry-core-client/src/components/lib/hooks/use-prop-ref'
import { sortByPdfPosition } from '../../tapestry-elements/items/pdf/pdf-annotations'

const domParser = new DOMParser()

export interface AnnotationsListItem {
  id: string
  text?: string
  data?: AnnotationDto
}

interface AnnotationsTabProps {
  annotationId?: string
  interactiveItem: EditableItemViewModel
}

export function AnnotationsTab({
  interactiveItem: { dto: itemDto },
  annotationId,
}: AnnotationsTabProps) {
  const dispatch = useDispatch()
  const focusElement = useFocusElement()
  const { reload } = useTapestryDataSyncCommands()
  const onCommentsChangedRef = usePropRef(() => reload({ items: [itemDto.id] }))

  const text = itemDto.type === 'text' ? itemDto.text : undefined
  const annotationTexts = useMemo(() => {
    // An annotation can be split into several elements, so we join their texts
    const texts = new Map<string, string>()
    if (text !== undefined) {
      domParser
        .parseFromString(text, 'text/html')
        .querySelectorAll(`[${ANNOTATION_EXTENSION_ID_ATTR}]`)
        .forEach((el) => {
          const id = el.getAttribute(ANNOTATION_EXTENSION_ID_ATTR)
          if (id) {
            texts.set(id, (texts.get(id) ?? '') + el.textContent)
          }
        })
    }
    return texts
  }, [text])

  const annotations = useMemo((): AnnotationsListItem[] | undefined => {
    if (!itemDto.annotations) {
      return
    }
    if (itemDto.type === 'video' || itemDto.type === 'audio') {
      return sortBy(itemDto.annotations, [(a) => a.startTime ?? 0]).map((data) => ({
        id: data.id,
        data,
      }))
    }
    if (itemDto.type === 'text') {
      const annotationsMap = arrayToIdMap(itemDto.annotations)
      return [...annotationTexts].map(([id, text]) => ({ id, text, data: annotationsMap[id] }))
    }
    if (itemDto.type === 'pdf') {
      return sortByPdfPosition(itemDto.annotations).map((data) => ({
        id: data.id,
        text: data.quote ?? undefined,
        data,
      }))
    }
  }, [itemDto.annotations, itemDto.type, annotationTexts])

  if (!annotations) {
    return <LoadingLogoIcon />
  }

  const focusAnnotation = (annotationId: string) => focusElement(itemDto.id, { annotationId })
  const openAnnotationComments = (annotationId: string) => {
    focusAnnotation(annotationId)
    dispatch(setSidePane({ type: EditorSidePaneType.ItemAnnotations, data: { annotationId } }))
  }

  const isItemAnnotation = annotations.some((a) => a.id === annotationId)

  return annotationId && isItemAnnotation ? (
    <AnnotationCommentsList
      annotationId={annotationId}
      annotations={annotations}
      onPrev={openAnnotationComments}
      onNext={openAnnotationComments}
      onViewAll={() => dispatch(setSidePane(EditorSidePaneType.ItemAnnotations))}
      onCommentsChanged={onCommentsChangedRef}
    />
  ) : (
    <AnnotationsList
      annotations={annotations}
      itemDto={itemDto}
      onOpenComments={openAnnotationComments}
      onAnnotationFocus={focusAnnotation}
    />
  )
}
