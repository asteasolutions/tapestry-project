import styles from './styles.module.css'
import { LazyList } from '../../../lazy-list'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { TapestrySearchParams } from '../../../../pages/tapestry/view-model'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { AnnotationsListItem } from '..'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { AnnotationItem } from './annotation-item'
import { useCallback } from 'react'
import { MEDIA_ANNOTATION_ITEM_TYPES } from 'tapestry-shared/src/utils'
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
            onFocus={() => onAnnotationFocus(id)}
            onOpenComments={onOpenComments}
          />
        ) : (
          <AnnotationNotFound />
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
  )
}
