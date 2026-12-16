import clsx from 'clsx'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { HighlightPreview } from './highlight-preview'
import { CommentPreview } from './comment-preview'
import styles from './styles.module.css'

interface AnnotationItemProps {
  annotation: AnnotationDto
  text?: string
  itemDto: ItemDto
  isActive: boolean
  onFocus: () => void
  onOpenComments: (annotationId: string) => void
}

export function AnnotationItem({
  annotation,
  text,
  itemDto,
  isActive,
  onFocus,
  onOpenComments,
}: AnnotationItemProps) {
  const { id } = annotation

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
            onOpenComments={() => onOpenComments(id)}
          />
        ) : (
          <CommentPreview
            annotation={annotation}
            itemDto={itemDto}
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
