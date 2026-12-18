import { ReactNode } from 'react'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { CommentTextContent } from '../../../../../comments-list/comment'
import { PreviewHeader } from '../preview-header'
import { ThreadSummary } from '../thread-summary'

interface CommentPreviewProps {
  annotation: AnnotationDto
  itemDto: ItemDto
  deleteButton: ReactNode
  onOpenComments: () => void
}

export function CommentPreview({
  annotation: { startTime, commentThread },
  itemDto,
  deleteButton,
  onOpenComments,
}: CommentPreviewProps) {
  return (
    <>
      {startTime !== null && <PreviewHeader itemDto={itemDto} startTime={startTime} />}
      {commentThread?.firstComment.deletedAt ? (
        <Text component="div" variant="bodySm">
          <em>[Deleted]</em>
        </Text>
      ) : (
        <CommentTextContent text={commentThread?.firstComment.text ?? ''} />
      )}
      {commentThread && (
        <ThreadSummary commentThread={commentThread} onOpenComments={onOpenComments}>
          {deleteButton}
        </ThreadSummary>
      )}
    </>
  )
}
