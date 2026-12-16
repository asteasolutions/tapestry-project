import { ReactNode } from 'react'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { Avatar } from '../../../../../avatar'
import { HighlightQuote } from '../../../../highlight-quote'
import { PreviewHeader } from '../preview-header'
import { ThreadSummary } from '../thread-summary'
import styles from './styles.module.css'

interface HighlightPreviewProps {
  annotation: AnnotationDto
  text?: string
  itemDto: ItemDto
  deleteButton: ReactNode
  onOpenComments: () => void
}

export function HighlightPreview({
  annotation: { startTime, author, commentThread },
  text,
  itemDto,
  deleteButton,
  onOpenComments,
}: HighlightPreviewProps) {
  const hasMoment = startTime !== null

  return (
    <>
      <PreviewHeader itemDto={itemDto} startTime={startTime}>
        {text !== undefined ? (
          <HighlightQuote text={text} className={styles.spacer} />
        ) : (
          <>
            <span className={styles.label}>
              <Icon icon={hasMoment ? 'keep' : 'format_ink_highlighter'} size={14} />
              {hasMoment ? 'Pin' : 'Highlight'}
            </span>
            <span className={styles.spacer} />
          </>
        )}
        {author && <Avatar user={author} size="small" />}
        {deleteButton}
      </PreviewHeader>
      {commentThread && (
        <ThreadSummary commentThread={commentThread} onOpenComments={onOpenComments} />
      )}
    </>
  )
}
