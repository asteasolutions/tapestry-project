import styles from './styles.module.css'
import { LazyList } from '../../../lazy-list'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { TapestrySearchParams } from '../../../../pages/tapestry/view-model'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { AnnotationsListItem } from '..'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../../../../services/rest-resources'
import { useTapestryDataSyncCommands } from '../../../../pages/tapestry/tapestry-providers'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { AnnotationItem } from './annotation-item'
import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal'
import { useState } from 'react'
import { compact } from 'lodash-es'
import { MEDIA_ANNOTATION_ITEM_TYPES } from 'tapestry-core-client/src/view-model/utils'

export interface AnnotationsListProps {
  annotations: AnnotationsListItem[]
  itemDto: ItemDto
  onOpenComments: (annotationId: string) => void
  onAnnotationFocus: (annotationId: string) => void
  onDelete: () => void
}

export function AnnotationsList({
  annotations,
  itemDto,
  onOpenComments,
  onAnnotationFocus,
  onDelete,
}: AnnotationsListProps) {
  const {
    params: { annotationId },
  } = useNavigationState<TapestrySearchParams>()

  const [pendingDeletionId, setPendingDeletionId] = useState<string>()

  const { reload: tapestryReload } = useTapestryDataSyncCommands()
  const { trigger: deleteAnnotation, loading: deletingAnnotation } = useAsyncAction(
    async ({ signal }, annotationId: string) => {
      await resource('annotations').destroy({ id: annotationId }, { signal })
      if (itemDto.type === 'text') {
        await new Promise((res) =>
          tapestryReload({ items: [itemDto.id] }, undefined, () => res(true)),
        )
      }
      onDelete()
    },
  )

  const itemId = itemDto.id
  const allAnnotations = compact(annotations.map((a) => a.data))

  return (
    <>
      <LazyList<AnnotationsListItem>
        key={itemId}
        autoReload={false}
        className={styles.root}
        requestItems={(skip, limit) =>
          Promise.resolve({
            data: annotations.slice(skip, skip + limit),
            total: annotations.length,
            skip,
          })
        }
        renderItem={({ data, id }) =>
          data ? (
            <AnnotationItem
              annotation={data}
              allAnnotations={allAnnotations}
              itemDto={itemDto}
              isActive={annotationId === id}
              isDeleting={deletingAnnotation}
              onFocus={() => onAnnotationFocus(id)}
              onOpenComments={onOpenComments}
              onDelete={() => setPendingDeletionId(id)}
            />
          ) : (
            <Text>MISSING ANNOTATION</Text>
          )
        }
        emptyPlaceholder={
          <div className={styles.emptyPlaceholder}>
            <Text component="p" variant="bodySm">
              {MEDIA_ANNOTATION_ITEM_TYPES.includes(itemDto.type)
                ? 'Pin or comment on a moment from the item’s top-right corner'
                : 'Select some text to add a comment'}
            </Text>
          </div>
        }
        loadingIndicator={null}
      />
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
