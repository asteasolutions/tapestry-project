import clsx from 'clsx'
import { sumBy, uniqBy } from 'lodash-es'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { formatMediaTime } from 'tapestry-core/src/lib/string'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { useSession } from '../../../../../layouts/session'
import { useTapestryData } from '../../../../../pages/tapestry/tapestry-providers'
import { Avatar } from '../../../../avatar'
import { CommentTextContent } from '../../../../comments-list/comment'
import { MomentThumbnail } from '../../moment-thumbnail'
import styles from './styles.module.css'

interface AnnotationItemProps {
  annotation: AnnotationDto
  allAnnotations: AnnotationDto[]
  itemDto: ItemDto
  isActive: boolean
  isDeleting: boolean
  onFocus: () => void
  onOpenComments: (annotationId: string) => void
  onDelete: () => void
}

export function AnnotationItem({
  annotation,
  allAnnotations,
  itemDto,
  isActive,
  isDeleting,
  onFocus,
  onOpenComments,
  onDelete,
}: AnnotationItemProps) {
  const { user } = useSession()
  const tapestryOwnerId = useTapestryData('ownerId')

  const { id, isHighlight, startTime, author, authorId, commentThread } = annotation
  const hasMoment = startTime !== null
  const canDelete = !!user && (authorId === user.id || tapestryOwnerId === user.id)

  const threadComments = isHighlight
    ? allAnnotations.filter((a) => !a.isHighlight && hasMoment && a.startTime === startTime)
    : [annotation]
  const threadAuthors = uniqBy(
    threadComments.flatMap((c) => c.commentThread?.authors ?? []),
    'id',
  )
  const threadSize = sumBy(threadComments, (c) => c.commentThread?.size ?? 0)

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
        if (!(e.target instanceof HTMLElement && e.target.closest('button'))) {
          onFocus()
        }
      }}
    >
      <div className={styles.preview}>
        {(hasMoment || isHighlight) && (
          <Text component="div" variant="bodySm" className={styles.header}>
            {hasMoment && (
              <>
                <MomentThumbnail itemDto={itemDto} time={startTime} />
                <Icon icon="play_arrow" filled size={14} />
                {formatMediaTime(startTime)}
              </>
            )}
            {isHighlight && (
              <>
                <span className={styles.highlightLabel}>
                  <Icon icon={hasMoment ? 'keep' : 'format_ink_highlighter'} size={14} />
                  {hasMoment ? 'Pin' : 'Highlight'}
                </span>
                <span className={styles.spacer} />
                {author && <Avatar user={author} size="small" />}
                {deleteButton}
              </>
            )}
          </Text>
        )}

        {!isHighlight &&
          (commentThread?.firstComment.deletedAt ? (
            <Text component="div" variant="bodySm">
              <em>[Deleted]</em>
            </Text>
          ) : (
            <CommentTextContent text={commentThread?.firstComment.text ?? ''} />
          ))}

        {threadComments.length > 0 && (
          <div className={styles.thread}>
            {threadAuthors.map((threadAuthor) => (
              <Avatar user={threadAuthor} size="small" key={threadAuthor.id} />
            ))}
            <Button
              className={styles.commentsCount}
              typography="bodyXs"
              variant="tertiary"
              onClick={() => onOpenComments(threadComments[0].id)}
            >
              <Icon icon="chat_bubble" size={12} />
              {threadSize} comment{threadSize === 1 ? '' : 's'}
            </Button>
            {!isHighlight && deleteButton}
          </div>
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
