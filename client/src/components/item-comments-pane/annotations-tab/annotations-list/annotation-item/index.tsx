import clsx from 'clsx'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { useSession } from '../../../../../layouts/session'
import { useTapestryData } from '../../../../../pages/tapestry/tapestry-providers'
import { HighlightPreview } from './highlight-preview'
import { CommentPreview } from './comment-preview'
import styles from './styles.module.css'

interface AnnotationItemProps {
  annotation: AnnotationDto
  text?: string
  itemDto: ItemDto
  isActive: boolean
  isDeleting: boolean
  onFocus: () => void
  onOpenComments: (annotationId: string) => void
  onDelete: () => void
}

export function AnnotationItem({
  annotation,
  text,
  itemDto,
  isActive,
  isDeleting,
  onFocus,
  onOpenComments,
  onDelete,
}: AnnotationItemProps) {
  const { user } = useSession()
  const tapestryOwnerId = useTapestryData('ownerId')
  const isEdit = useTapestryData('interactionMode') === 'edit'

  const { id, authorId } = annotation
  const canDelete = !isEdit && !!user && (authorId === user.id || tapestryOwnerId === user.id)

  const deleteButton = canDelete && (
    <Button
      disabled={isDeleting}
      size="small"
      icon="delete"
      variant="tertiary-negative"
      aria-label="Delete annotation"
      onClick={onDelete}
      tooltip={{ side: 'bottom', children: 'Delete' }}
    />
  )

  return (
    <div
      className={clsx(styles.root, { [styles.active]: isActive })}
      tabIndex={0}
      role="button"
      onClick={(e) => {
        if (!(e.target instanceof HTMLElement && e.target.closest('button, a'))) {
          onFocus()
        }
      }}
    >
      <div className={styles.preview}>
        {annotation.isHighlight ? (
          <HighlightPreview
            annotation={annotation}
            text={text}
            itemDto={itemDto}
            deleteButton={deleteButton}
            onOpenComments={() => onOpenComments(id)}
          />
        ) : (
          <CommentPreview
            annotation={annotation}
            itemDto={itemDto}
            deleteButton={deleteButton}
            onOpenComments={() => onOpenComments(id)}
          />
        )}
      </div>

      <Button
        className={styles.arrowButton}
        variant="tertiary"
        icon="chevron_right"
        onClick={() => onOpenComments(id)}
      />
    </div>
  )
}
