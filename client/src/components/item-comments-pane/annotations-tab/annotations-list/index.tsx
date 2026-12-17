import styles from './styles.module.css'
import { LazyList } from '../../../lazy-list'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { TapestrySearchParams } from '../../../../pages/tapestry/view-model'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { AnnotationsListItem } from '..'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../../../../services/rest-resources'
import {
  useTapestryData,
  useTapestryDataSyncCommands,
} from '../../../../pages/tapestry/tapestry-providers'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { AnnotationItem } from './annotation-item'
import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal'
import { useCallback, useState } from 'react'
import { MEDIA_ANNOTATION_ITEM_TYPES } from 'tapestry-shared/src/utils'
import { useSession } from '../../../../layouts/session'
import { SignInSection } from '../../../sign-in-section'
import { AnnotationNotFound } from '../annotation-comments-list/annotation-not-found'

export interface AnnotationsListProps {
  annotations: AnnotationsListItem[]
  itemDto: ItemDto
  onOpenComments: (annotationId: string) => void
  onAnnotationFocus: (annotationId: string) => void
}

export function AnnotationsList({
  annotations,
  itemDto,
  onOpenComments,
  onAnnotationFocus,
}: AnnotationsListProps) {
  const {
    params: { annotationId },
  } = useNavigationState<TapestrySearchParams>()

  const [pendingDeletionId, setPendingDeletionId] = useState<string>()
  const { user } = useSession()
  const isEdit = useTapestryData('interactionMode') === 'edit'

  const { reload: tapestryReload, reloadCommentThreads } = useTapestryDataSyncCommands()
  const { trigger: deleteAnnotation, loading: deletingAnnotation } = useAsyncAction(
    async ({ signal }, annotationId: string) => {
      await resource('annotations').destroy({ id: annotationId }, { signal })
      reloadCommentThreads()
      await new Promise((res) =>
        tapestryReload({ items: [itemDto.id] }, undefined, () => res(true)),
      )
      setPendingDeletionId(undefined)
    },
  )

  const itemId = itemDto.id

  const requestItems = useCallback(
    (skip: number, limit: number) =>
      Promise.resolve({
        data: annotations.slice(skip, skip + limit),
        total: annotations.length,
        skip,
      }),
    [annotations],
  )

  return (
    <>
      <LazyList<AnnotationsListItem>
        key={itemId}
        autoReload={false}
        className={styles.root}
        requestItems={requestItems}
        renderItem={({ data, id, text }) =>
          data ? (
            <AnnotationItem
              annotation={data}
              text={text}
              itemDto={itemDto}
              isActive={annotationId === id}
              isDeleting={deletingAnnotation}
              onFocus={() => onAnnotationFocus(id)}
              onOpenComments={onOpenComments}
              onDelete={() => setPendingDeletionId(id)}
            />
          ) : (
            <AnnotationNotFound />
          )
        }
        emptyPlaceholder={
          <div className={styles.emptyPlaceholder}>
            <Text component="p" variant="bodySm">
              {isEdit
                ? 'Switch to viewer mode to add comments'
                : MEDIA_ANNOTATION_ITEM_TYPES.includes(itemDto.type)
                  ? 'Pin or comment on a moment from the item’s top-right corner'
                  : 'Select some text to add a comment'}
            </Text>
          </div>
        }
        loadingIndicator={null}
      />
      {!user && <SignInSection>Sign in to comment</SignInSection>}
      {pendingDeletionId && (
        <SimpleModal
          title="Delete annotation"
          cancel={{ onClick: () => setPendingDeletionId(undefined) }}
          confirm={{
            text: 'Delete',
            variant: 'primary-negative',
            disabled: deletingAnnotation,
            onClick: () => deleteAnnotation(pendingDeletionId),
          }}
        >
          <Text>Are you sure you want to delete this annotation?</Text>
        </SimpleModal>
      )}
    </>
  )
}
