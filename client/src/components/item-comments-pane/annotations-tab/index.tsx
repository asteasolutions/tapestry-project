import { useEffect, useMemo } from 'react'
import { EditableItemViewModel, EditorSidePaneType } from '../../../pages/tapestry/view-model'
import { arrayToIdMap } from 'tapestry-core/src/utils'
import { ANNOTATION_EXTENSION_ID_ATTR } from 'tapestry-core/src/tiptap/annotation-extension'
import { compact, sortBy, uniq } from 'lodash-es'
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

const domParser = new DOMParser()

export interface AnnotationsListItem {
  id: string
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
  const textAnnotationIds = useMemo(
    () =>
      text === undefined
        ? []
        : uniq(
            compact(
              [
                ...domParser
                  .parseFromString(text, 'text/html')
                  .querySelectorAll(`[${ANNOTATION_EXTENSION_ID_ATTR}]`),
              ].map((el) => el.getAttribute(ANNOTATION_EXTENSION_ID_ATTR)),
            ),
          ),
    [text],
  )

  const annotations = useMemo((): AnnotationsListItem[] | undefined => {
    if (!itemDto.itemAnnotations) {
      return
    }
    if (itemDto.type === 'video' || itemDto.type === 'audio') {
      return sortBy(itemDto.itemAnnotations, [(a) => a.startTime ?? 0]).map((data) => ({
        id: data.id,
        data,
      }))
    }
    if (itemDto.type === 'text') {
      const annotationsMap = arrayToIdMap(itemDto.itemAnnotations)
      return textAnnotationIds.map((id) => ({ id, data: annotationsMap[id] }))
    }
  }, [itemDto.itemAnnotations, itemDto.type, textAnnotationIds])

  //This case is for collaboration: if other user adds a new comment, reload the item
  const textAnnotationIdsKey = textAnnotationIds.join()
  const hasMissingAnnotations = !!annotations?.some(({ data }) => !data)
  useEffect(() => {
    if (hasMissingAnnotations) {
      reload({ items: [itemDto.id] })
    }
  }, [textAnnotationIdsKey, hasMissingAnnotations, reload, itemDto.id])

  if (!annotations) {
    return <LoadingLogoIcon />
  }

  const focusAnnotation = (annotationId: string) => focusElement(itemDto.id, { annotationId })
  const openAnnotationComments = (annotationId: string) => {
    focusAnnotation(annotationId)
    dispatch(setSidePane({ type: EditorSidePaneType.ItemAnnotations, data: { annotationId } }))
  }

  return annotationId ? (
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
