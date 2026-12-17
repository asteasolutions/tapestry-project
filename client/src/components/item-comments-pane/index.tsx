import styles from './styles.module.css'
import { APIError } from '../../errors'
import { CommentsList } from '../comments-list'
import { TabPanel } from 'tapestry-core-client/src/components/lib/tab-panel/index'
import { useDispatch, useTapestryData } from '../../pages/tapestry/tapestry-providers'
import {
  setPendingAnnotation,
  setSidePane,
  setSnackbar,
} from '../../pages/tapestry/view-model/store-commands/tapestry'
import { EditorSidePaneType, FloatingSidePaneType } from '../../pages/tapestry/view-model'
import { AnnotationCommentInput } from './annotation-comment-input'
import { AnnotationsTab } from './annotations-tab'
import { SUPPORTING_ANNOTATION_ITEM_TYPES } from 'tapestry-shared/src/utils'

export interface ItemCommentsPaneProps {
  commentsPaneType: FloatingSidePaneType
  annotationId?: string
}

export function ItemCommentsPane({ commentsPaneType, annotationId }: ItemCommentsPaneProps) {
  const { interactiveElement, pendingAnnotation } = useTapestryData([
    'interactiveElement',
    'pendingAnnotation',
  ])
  const interactiveItem = useTapestryData(`items.${interactiveElement?.modelId ?? 'no-id'}`)
  const dispatch = useDispatch()

  if (!interactiveItem) {
    return
  }

  if (!SUPPORTING_ANNOTATION_ITEM_TYPES.includes(interactiveItem.dto.type)) {
    return <CommentsList contextType="item" contextId={interactiveItem.dto.id} />
  }

  const { size: totalComments, inlineCommentsCount } = interactiveItem.commentThread ?? {}
  const generalCommentsCount = (totalComments ?? 0) - (inlineCommentsCount ?? 0)

  return (
    <div className={styles.root}>
      <TabPanel
        tabs={{
          'item-annotations': `Inline ${inlineCommentsCount ? `(${inlineCommentsCount})` : ''}`,
          'item-comments': `General ${generalCommentsCount ? `(${generalCommentsCount})` : ''}`,
        }}
        selected={commentsPaneType}
        onSelect={(tabId) => {
          dispatch(setSidePane(tabId))
        }}
      />
      {commentsPaneType === EditorSidePaneType.ItemComments ? (
        <CommentsList contextType="item" contextId={interactiveItem.dto.id} />
      ) : pendingAnnotation ? (
        <AnnotationCommentInput
          pendingAnnotation={pendingAnnotation}
          onCreate={(newAnnotationId) => {
            dispatch(
              setPendingAnnotation(null),
              setSidePane({
                type: EditorSidePaneType.ItemAnnotations,
                data: { annotationId: newAnnotationId },
              }),
            )
          }}
          onError={(error) =>
            dispatch(
              setSnackbar({
                content:
                  error instanceof APIError && error.data.name === 'BadRequestError'
                    ? error.message
                    : 'Error while creating inline comment',
                variant: 'error',
              }),
            )
          }
        />
      ) : (
        <AnnotationsTab interactiveItem={interactiveItem} annotationId={annotationId} />
      )}
    </div>
  )
}
