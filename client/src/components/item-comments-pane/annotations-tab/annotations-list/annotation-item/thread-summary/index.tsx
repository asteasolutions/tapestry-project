import { ReactNode } from 'react'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { Avatar } from '../../../../../avatar'
import styles from './styles.module.css'

interface ThreadSummaryProps {
  commentThread: NonNullable<AnnotationDto['commentThread']>
  onOpenComments: () => void
  children?: ReactNode
}

export function ThreadSummary({ commentThread, onOpenComments, children }: ThreadSummaryProps) {
  return (
    <div className={styles.root}>
      {commentThread.authors.map((author) => (
        <Avatar user={author} size="small" key={author.id} />
      ))}
      <Button
        className={styles.commentsCount}
        typography="bodyXs"
        variant="tertiary"
        onClick={onOpenComments}
      >
        <Icon icon="chat_bubble" size={12} />
        {commentThread.size} comment{commentThread.size === 1 ? '' : 's'}
      </Button>
      {children}
    </div>
  )
}
