import clsx from 'clsx'
import { intlFormat } from 'date-fns'
import { useState } from 'react'
import { IconButton } from 'tapestry-core-client/src/components/lib/buttons/index'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { typographyClassName } from 'tapestry-core-client/src/theme/index'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { useSession } from '../../../../layouts/session'
import { fullName } from '../../../../model/data/utils'
import { formatMediaTime } from 'tapestry-core/src/lib/string'
import {
  useTapestryData,
  useTapestryDataSyncCommands,
} from '../../../../pages/tapestry/tapestry-providers'
import { resource } from '../../../../services/rest-resources'
import { Avatar } from '../../../avatar'
import { HighlightQuote } from '../../highlight-quote'
import styles from './styles.module.css'

interface HighlightEntryProps {
  highlight: AnnotationDto
  // the highlighted text, for highlights in text items
  text?: string
  onDelete: () => void
}

export function HighlightEntry({ highlight, text, onDelete }: HighlightEntryProps) {
  const { user } = useSession()
  const ownerId = useTapestryData('ownerId')
  const { reloadCommentThreads } = useTapestryDataSyncCommands()
  const isEdit = useTapestryData('interactionMode') === 'edit'
  const canDelete = !isEdit && (highlight.authorId === user?.id || ownerId === user?.id)

  const label = text === undefined ? 'pin' : 'highlight'
  const [deleting, setDeleting] = useState(false)

  const { trigger: deleteHighlight, loading: deleteInProgress } = useAsyncAction(
    async ({ signal }) => {
      await resource('annotations').destroy({ id: highlight.id }, { signal })
      reloadCommentThreads()
      setDeleting(false)
      onDelete()
    },
  )

  return (
    <div className={styles.root}>
      <div className={clsx(styles.header, typographyClassName('bodyXs'))}>
        {highlight.author && (
          <>
            <Avatar size="small" user={highlight.author} />
            <span className={styles.author}>{fullName(highlight.author)}</span>
            {ownerId === highlight.authorId && <span className={styles.authorChip}>Author</span>}
          </>
        )}
        <span style={{ flex: 1 }} />
        <span className={styles.date}>
          {intlFormat(highlight.createdAt, {
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: 'numeric',
          })}
        </span>
        {canDelete && (
          <IconButton
            size="small"
            icon="delete"
            aria-label={`Delete ${label}`}
            className={styles.deleteButton}
            onClick={() => setDeleting(true)}
            tooltip={{ side: 'bottom', children: 'Delete' }}
          />
        )}
      </div>
      {text !== undefined ? (
        <HighlightQuote text={text} className={styles.content} />
      ) : (
        <Text component="div" variant="bodySm" className={styles.content}>
          <Icon icon="keep" size={16} />
          <strong>Pin</strong>
          {typeof highlight.startTime === 'number' && (
            <em className={styles.time}>{formatMediaTime(highlight.startTime)}</em>
          )}
        </Text>
      )}
      {deleting && (
        <SimpleModal
          title={`Delete ${label}`}
          cancel={{ onClick: () => setDeleting(false) }}
          confirm={{
            text: 'Delete',
            variant: 'primary-negative',
            disabled: deleteInProgress,
            onClick: deleteHighlight,
          }}
        >
          <Text>Are you sure you want to delete this {label}?</Text>
        </SimpleModal>
      )}
    </div>
  )
}
