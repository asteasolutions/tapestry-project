import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal/index'
import styles from './styles.module.css'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { IconButton } from 'tapestry-core-client/src/components/lib/buttons'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../../../services/rest-resources'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'

export interface ResetInvitationDialogProps {
  tapestryId: string
  onClose: () => void
  onGoBack: (message?: string) => void
}

export function ResetInvitationDialog({
  tapestryId,
  onClose,
  onGoBack,
}: ResetInvitationDialogProps) {
  const {
    perform: resetInvitation,
    loading: resettingInvitation,
    error,
  } = useAsyncAction(
    async ({ signal }) => {
      await resource('tapestryInvitations').create({ canEdit: true, tapestryId }, undefined, {
        signal,
      })
      return true
    },
    {
      onAfterAction: (dataOrError) => {
        if (!(dataOrError instanceof Error)) {
          onGoBack('Invite link reset')
        }
      },
    },
  )

  return (
    <SimpleModal
      title={
        <div className={styles.titleContainer}>
          <IconButton onClick={() => onGoBack()} aria-label="Go back" icon="arrow_back" />
          <Text variant="h6">Reset invite link</Text>
        </div>
      }
      onClose={onClose}
      cancel={{ onClick: onGoBack, text: 'Keep the old link' }}
      confirm={{
        onClick: resetInvitation,
        text: 'Reset link',
        disabled: resettingInvitation,
      }}
      classes={{ root: styles.root }}
    >
      <div className={styles.warningContainer}>
        <Icon component="div" icon="warning" />
        <Text variant="bodySm">
          Creating a new invitation link will invalidate the existing one.
        </Text>
      </div>
      <Text>
        People who have used the current invitation link to join your tapestry will continue to have
        access to the tapestry, but new people trying to join via the old link will no longer be
        able to.
      </Text>
      {!!error && (
        <Text variant="bodySm" textType="error">
          Error while resetting link
        </Text>
      )}
    </SimpleModal>
  )
}
