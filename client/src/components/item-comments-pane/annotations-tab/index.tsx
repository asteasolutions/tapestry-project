import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { EditableItemViewModel, EditorSidePaneType } from '../../../pages/tapestry/view-model'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { listAll, resource } from '../../../services/rest-resources'
import { arrayToIdMap } from 'tapestry-core/src/utils'
import { ANNOTATION_EXTENSION_ID_ATTR } from 'tapestry-core/src/tiptap/annotation-extension'
import { compact, noop, uniq } from 'lodash-es'
import { LoadingLogoIcon } from '../../loading-logo-icon'
import { AnnotationsList } from './annotations-list'
import { AnnotationCommentsList } from './annotation-comments-list'
import { useDispatch } from '../../../pages/tapestry/tapestry-providers'
import { setSidePane } from '../../../pages/tapestry/view-model/store-commands/tapestry'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { useFocusElement } from 'tapestry-core-client/src/components/tapestry/hooks/use-focus-element'
import { usePropRef } from 'tapestry-core-client/src/components/lib/hooks/use-prop-ref'
import { useMediaAnnotations } from '../../../hooks/media-annotations/use-media-annotations'
import { MEDIA_ANNOTATION_ITEM_TYPES } from 'tapestry-core-client/src/view-model/utils'

const domParser = new DOMParser()

export interface AnnotationsListItem {
  id: string
  data?: AnnotationDto
}

interface AnnotationsTabProps {
  annotationId?: string
  interactiveItem: EditableItemViewModel<ItemDto>
}

export function AnnotationsTab({
  interactiveItem: { dto: itemDto },
  annotationId,
}: AnnotationsTabProps) {
  const dispatch = useDispatch()
  const focusElement = useFocusElement()
  const isMedia = MEDIA_ANNOTATION_ITEM_TYPES.includes(itemDto.type)
  const mediaAnnotations = useMediaAnnotations(itemDto.id, isMedia)

  const {
    data: textAnnotations,
    loading: loadingText,
    reload: reloadText,
  } = useAsync(
    async ({ signal }) => {
      if (itemDto.type !== 'text') {
        return []
      }
      const annotations = await listAll(
        resource('annotations'),
        {
          filter: {
            'itemId:eq': itemDto.id,
          },
          orderBy: '-createdAt',
          include: ['author', 'commentThread'],
        },
        signal,
      )
      const annotationsMap = arrayToIdMap(annotations)
      const annotationAttributeValues = uniq(
        compact(
          [
            ...domParser
              .parseFromString(itemDto.text, 'text/html')
              .querySelectorAll(`[${ANNOTATION_EXTENSION_ID_ATTR}]`),
          ].map((el) => el.getAttribute(ANNOTATION_EXTENSION_ID_ATTR)),
        ),
      )
      return annotationAttributeValues.map((id) => ({ id, data: annotationsMap[id] }))
    },
    [itemDto],
  )

  const reload = () => (isMedia ? mediaAnnotations.reload(noop) : reloadText(noop))
  const onCommentsChangedRef = usePropRef(reload)

  const annotations: AnnotationsListItem[] | undefined = isMedia
    ? mediaAnnotations.annotations?.map((data) => ({ id: data.id, data }))
    : textAnnotations

  if ((!isMedia && loadingText) || !annotations) {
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
      onDelete={reload}
    />
  )
}
