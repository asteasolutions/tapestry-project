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
import { useTapestryData } from '../../../../pages/tapestry/tapestry-providers'
import { resource } from '../../../../services/rest-resources'
import { Avatar } from '../../../avatar'
import styles from './styles.module.css'

interface PinEntryProps {
  pin: AnnotationDto
  onDelete: () => void
}

export function PinEntry({ pin, onDelete }: PinEntryProps) {
  const { user } = useSession()
  const ownerId = useTapestryData('ownerId')
  const canDelete = pin.authorId === user?.id || ownerId === user?.id

  const [isHovered, setIsHovered] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const { trigger: deletePin, loading: deleteInProgress } = useAsyncAction(async ({ signal }) => {
    await resource('annotations').destroy({ id: pin.id }, { signal })
    setDeleting(false)
    onDelete()
  })

  return (
    <div
      className={styles.root}
      onMouseOver={() => setIsHovered(true)}
      onMouseOut={() => setIsHovered(false)}
    >
      <div className={clsx(styles.header, typographyClassName('bodyXs'))}>
        {pin.author && (
          <>
            <Avatar size="small" user={pin.author} />
            <span className={styles.author}>{fullName(pin.author)}</span>
            {ownerId === pin.authorId && <span className={styles.authorChip}>Author</span>}
          </>
        )}
        <span style={{ flex: 1 }} />
        {isHovered && canDelete ? (
          <IconButton
            size="small"
            icon="delete"
            aria-label="Delete pin"
            className={styles.deleteButton}
            onClick={() => setDeleting(true)}
            tooltip={{ side: 'bottom', children: 'Delete' }}
          />
        ) : (
          <span className={styles.date}>
            {intlFormat(pin.createdAt, {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: 'numeric',
            })}
          </span>
        )}
      </div>
      <Text component="div" variant="bodySm" className={styles.content}>
        <Icon icon="keep" size={16} />
        <strong>Pin</strong>
        {typeof pin.startTime === 'number' && (
          <em className={styles.time}>{formatMediaTime(pin.startTime)}</em>
        )}
      </Text>
      {deleting && (
        <SimpleModal
          title="Delete pin"
          cancel={{ onClick: () => setDeleting(false) }}
          confirm={{
            text: 'Delete',
            variant: 'primary-negative',
            disabled: deleteInProgress,
            onClick: deletePin,
          }}
        >
          <Text>Are you sure you want to delete this pin?</Text>
        </SimpleModal>
      )}
    </div>
  )
}
