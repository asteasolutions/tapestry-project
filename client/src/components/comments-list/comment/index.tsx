import clsx from 'clsx'
import { intlFormat, isEqual } from 'date-fns'
import styles from './styles.module.css'
import { typographyClassName } from 'tapestry-core-client/src/theme/index'
import { CommentDto } from 'tapestry-shared/src/data-transfer/resources/dtos/comment'
import { Avatar } from '../../avatar'
import { fullName } from '../../../model/data/utils'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { useSession } from '../../../layouts/session'
import { useEffect, useRef, useState } from 'react'
import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal/index'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../../../services/rest-resources'
import { MESSAGE_CONTROLS_MASK, MessageInput } from '../../message-input'
import { useTapestryData } from '../../../pages/tapestry/tapestry-providers'
import { Tooltip } from 'tapestry-core-client/src/components/lib/tooltip/index'
import { RichTextEditor } from 'tapestry-core-client/src/components/lib/rich-text-editor'
import { useNavigate } from 'react-router'
import { useTapestryPath } from '../../../hooks/use-tapestry-path'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { TapestrySearchParams } from '../../../pages/tapestry/view-model'
import { CommentActionsMenu } from '../../comment-actions-menu'

interface CommentContentProps {
  text: string
}

export function CommentTextContent({ text }: CommentContentProps) {
  const navigate = useNavigate()
  const interactionMode = useTapestryData('interactionMode')
  const tapestryPath = useTapestryPath(interactionMode)

  return (
    <RichTextEditor
      controls={MESSAGE_CONTROLS_MASK}
      events={{
        onClick: async (e: React.MouseEvent<HTMLDivElement>) => {
          const anchor = (e.target as HTMLElement).closest('a')
          if (!anchor) return

          const href = anchor.getAttribute('href')
          if (!href) return

          const isInternal = href.startsWith('?')

          if (isInternal) {
            e.preventDefault()

            await navigate(`${tapestryPath}${href}`, {
              replace: false,
              state: { timestamp: Date.now() },
            })
          }
        },
      }}
      value={text}
      isEditable={false}
    />
  )
}

let lastScrolledNavigation: number | undefined | 'none' = 'none'

interface CommentProps {
  comment: CommentDto
  tapestryAuthorId: string
  isEditing: boolean
  setEditing: (value: boolean) => void
  onDelete?: () => void
  onEdit?: (newComment: CommentDto) => void
  isReply?: boolean
  readOnly?: boolean
  linkParams?: Record<string, string>
}

function CommentContent({ createdAt, updatedAt, deletedAt, text }: CommentDto) {
  const lastUpdate = isEqual(updatedAt, createdAt) ? undefined : updatedAt

  if (deletedAt) {
    return (
      <Text component="div" variant="bodySm" className={styles.commentText}>
        <em>[Deleted]</em>
      </Text>
    )
  }

  return (
    <div className={styles.commentText}>
      <CommentTextContent text={text} />
      {lastUpdate && (
        <Text variant="bodyXs" className={styles.editLabel}>
          (edited)
          <Tooltip side="top" offset={4}>
            {intlFormat(lastUpdate, {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: 'numeric',
            })}
          </Tooltip>
        </Text>
      )}
    </div>
  )
}

export function Comment({
  comment,
  tapestryAuthorId,
  isEditing,
  setEditing,
  onDelete,
  onEdit,
  isReply,
  readOnly,
  linkParams,
}: CommentProps) {
  const { user } = useSession()

  const isDeleted = !!comment.deletedAt
  const isAuthor = comment.authorId === user?.id
  const isTapestryOwner = !!user && tapestryAuthorId === user.id
  const canModify = !readOnly && !isDeleted && (isAuthor || isTapestryOwner)

  const { id } = comment

  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const { params, locationState } = useNavigationState<TapestrySearchParams>()
  const isLinked = params.commentId === id
  const navigationTimestamp = locationState?.timestamp
  const rootRef = useRef<HTMLDivElement>(null)

  // Scroll to the comment when a link to it is opened
  useEffect(() => {
    if (!isLinked || navigationTimestamp === lastScrolledNavigation) return
    const timeout = setTimeout(() => {
      lastScrolledNavigation = navigationTimestamp
      rootRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
    return () => clearTimeout(timeout)
  }, [isLinked, navigationTimestamp])

  const { trigger: deleteComment, loading: deleteInProgress } = useAsyncAction(
    async ({ signal }) => {
      await resource('comments').destroy({ id }, { signal })
      setDeleting(false)
      onDelete?.()
    },
  )

  const { trigger: editComment } = useAsyncAction(async ({ signal }, text: string) => {
    const newComment = await resource('comments').update({ id }, { text }, undefined, { signal })
    setEditing(false)
    onEdit?.(newComment)
  })

  const noun = isReply ? 'reply' : 'comment'
  const replyCount = comment.contextType === 'comment' ? 0 : (comment.replies?.length ?? 0)

  return (
    <div ref={rootRef}>
      <div className={clsx(styles.commentHeader, typographyClassName('bodyXs'))}>
        <Avatar size="small" user={comment.author!} />
        <span className={styles.commentAuthor}>{fullName(comment.author!)}</span>
        {tapestryAuthorId === comment.authorId && <span className={styles.authorChip}>Author</span>}
        <span style={{ flex: 1 }} />
        <span className={styles.commentDate}>
          {intlFormat(comment.createdAt, {
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: 'numeric',
          })}
        </span>
        {!isDeleted && (
          <CommentActionsMenu
            linkParams={linkParams && { ...linkParams, commentId: id }}
            onEdit={isAuthor && canModify ? () => setEditing(!isEditing) : undefined}
            onDelete={canModify ? () => setDeleting(true) : undefined}
            isOpen={isMenuOpen}
            setIsOpen={setIsMenuOpen}
          />
        )}
      </div>
      {isEditing && canModify ? (
        <MessageInput
          placeholder={isReply ? 'Reply' : 'Add comment'}
          onSubmit={editComment}
          className={styles.editComment}
          value={comment.text}
          autoFocus
          onCancel={() => setEditing(false)}
        />
      ) : (
        <CommentContent {...comment} />
      )}
      {deleting && (
        <SimpleModal
          title={`Delete ${noun}`}
          cancel={{ onClick: () => setDeleting(false) }}
          confirm={{
            text: 'Delete',
            variant: 'primary-negative',
            disabled: deleteInProgress,
            onClick: deleteComment,
          }}
        >
          <Text>
            Are you sure you want to delete this {noun}?
            {replyCount > 0 &&
              ` Its ${replyCount === 1 ? 'reply' : `${replyCount} replies`} will stay under a deleted placeholder.`}{' '}
            This can’t be undone.
          </Text>
        </SimpleModal>
      )}
    </div>
  )
}
