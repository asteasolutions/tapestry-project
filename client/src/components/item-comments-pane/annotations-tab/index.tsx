import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { EditableItemViewModel, EditorSidePaneType } from '../../../pages/tapestry/view-model'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { listAll, resource } from '../../../services/rest-resources'
import { arrayToIdMap } from 'tapestry-core/src/utils'
import { ANNOTATION_EXTENSION_ID_ATTR } from 'tapestry-core/src/tiptap/annotation-extension'
import { noop } from 'lodash-es'
import { LoadingLogoIcon } from '../../loading-logo-icon'
import { AnnotationsList } from './annotations-list'
import { AnnotationCommentsList } from './annotation-comments-list'
import { useDispatch } from '../../../pages/tapestry/tapestry-providers'
import { setSidePane } from '../../../pages/tapestry/view-model/store-commands/tapestry'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { useFocusElement } from 'tapestry-core-client/src/components/tapestry/hooks/use-focus-element'
import { usePropRef } from 'tapestry-core-client/src/components/lib/hooks/use-prop-ref'

const domParser = new DOMParser()

export interface AnnotationsListItem {
  id: string
  text: string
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

  const {
    data: annotations,
    loading,
    reload,
  } = useAsync(
    async ({ signal }) => {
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
      if (itemDto.type === 'text') {
        // An annotation can be split into several elements, so we join their texts
        const annotationTexts = new Map<string, string>()
        domParser
          .parseFromString(itemDto.text, 'text/html')
          .querySelectorAll(`[${ANNOTATION_EXTENSION_ID_ATTR}]`)
          .forEach((el) => {
            const id = el.getAttribute(ANNOTATION_EXTENSION_ID_ATTR)
            if (id) {
              annotationTexts.set(id, (annotationTexts.get(id) ?? '') + el.textContent)
            }
          })
        return [...annotationTexts].map(([id, text]) => ({ id, text, data: annotationsMap[id] }))
      }
      return []
    },
    [itemDto],
  )

  const onCommentsChangedRef = usePropRef(() => reload(noop))

  if (loading || !annotations) {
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
      onDelete={() => reload(noop)}
    />
  )
}
