import { useEffect, useState } from 'react'
import { CommentDto } from 'tapestry-shared/src/data-transfer/resources/dtos/comment'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import styles from './styles.module.css'
import { Comment } from '../comment'
import { MessageInput } from '../../message-input'
import { resource } from '../../../services/rest-resources'
import { useSession } from '../../../layouts/session'
import { useDispatch } from '../../../pages/tapestry/tapestry-providers'
import { setSnackbar } from '../../../pages/tapestry/view-model/store-commands/tapestry'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { TapestrySearchParams } from '../../../pages/tapestry/view-model'

interface CommentRepliesProps {
  comment: CommentDto
  tapestryAuthorId: string
  defaultExpanded?: boolean
  replying: boolean
  setReplying: (value: boolean) => void
  onRepliesChanged: () => unknown
  linkParams?: Record<string, string>
}

export function CommentReplies({
  comment,
  tapestryAuthorId,
  defaultExpanded = false,
  replying,
  setReplying,
  onRepliesChanged,
  linkParams,
}: CommentRepliesProps) {
  const { user } = useSession()
  const dispatch = useDispatch()
  const { params, locationState } = useNavigationState<TapestrySearchParams>()
  const replies = comment.contextType === 'comment' ? [] : (comment.replies ?? [])
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null)

  const isReplyLinked = replies.some((reply) => reply.id === params.commentId)
  const navigationTimestamp = locationState?.timestamp
  useEffect(() => {
    if (isReplyLinked) setExpanded(true)
  }, [isReplyLinked, navigationTimestamp])

  const canReply = !!user && !comment.deletedAt && comment.contextType !== 'comment'

  if (replies.length === 0 && !canReply) {
    return null
  }

  const postReply = async (text: string) => {
    try {
      await resource('comments').create({
        tapestryId: comment.tapestryId,
        contextType: 'comment',
        contextId: comment.id,
        text,
      })
    } catch (error) {
      // MessageInput keeps the text when submitting fails, so the user can simply retry.
      dispatch(setSnackbar({ content: 'Couldn’t post your reply', variant: 'error' }))
      throw error
    }
    setReplying(false)
    setExpanded(true)
    await onRepliesChanged()
  }

  const showThread = expanded && (replies.length > 0 || replying)

  return (
    <div className={styles.root}>
      <div className={styles.actions}>
        {replies.length > 0 && (
          <Button
            variant="tertiary"
            size="small"
            typography="bodyXs"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded
              ? 'Hide replies'
              : `${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`}
          </Button>
        )}
        {canReply && !(replying && expanded) && (
          <Button
            variant="tertiary"
            size="small"
            typography="bodyXs"
            onClick={() => {
              setReplying(true)
              setExpanded(true)
            }}
          >
            Reply
          </Button>
        )}
      </div>
      {showThread && (
        <div className={styles.thread}>
          {replies.map((reply) => (
            <Comment
              key={reply.id}
              comment={reply}
              isReply
              linkParams={linkParams}
              tapestryAuthorId={tapestryAuthorId}
              isEditing={editingReplyId === reply.id}
              setEditing={(value) => setEditingReplyId(value ? reply.id : null)}
              onDelete={() => {
                if (editingReplyId === reply.id) setEditingReplyId(null)
                void onRepliesChanged()
              }}
              onEdit={() => void onRepliesChanged()}
            />
          ))}
          {replying && (
            <MessageInput
              placeholder="Reply"
              autoFocus
              className={styles.replyInput}
              onCancel={() => setReplying(false)}
              onSubmit={postReply}
            />
          )}
        </div>
      )}
    </div>
  )
}
