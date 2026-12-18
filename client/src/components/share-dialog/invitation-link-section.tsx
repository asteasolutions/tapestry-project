import { TapestryDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry'
import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { resource } from '../../services/rest-resources'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { noop } from 'lodash-es'
import styles from './styles.module.css'
import { useSession } from '../../layouts/session'
import clsx from 'clsx'

interface InvitationLinkSectionProps {
  tapestry: TapestryDto
  onMessage: (message: string) => unknown
  onResettingInvitation: () => void
}

export function InvitationLinkSection({
  tapestry,
  onMessage,
  onResettingInvitation,
}: InvitationLinkSectionProps) {
  const { id } = tapestry
  const {
    data: invitationsResponse,
    loading: loadingInvitation,
    reload,
  } = useAsync(
    ({ signal }) =>
      resource('tapestryInvitations').list(
        { filter: { 'tapestryId:eq': id }, limit: 1 },
        { signal },
      ),
    [id],
    { clearDataOnReload: false },
  )

  const isOwner = useSession().user?.id === tapestry.ownerId

  const invitation = invitationsResponse?.data[0]

  const { perform: createInvitation, loading: creatingInvitation } = useAsyncAction(
    async ({ signal }) => {
      await resource('tapestryInvitations').create({ canEdit: true, tapestryId: id }, undefined, {
        signal,
      })
      reload(noop)
    },
  )

  const link = `${window.origin}?invitation=${invitation?.id}`

  return (
    <>
      <div className={styles.collaboratorHeader}>
        <Text component="div" style={{ fontWeight: 600 }}>
          Collaborators
        </Text>
        <Text component="div" variant="bodyXs" style={{ color: 'var(--theme-text-disabled)' }}>
          Invite people with a link to join as an editor until you reset or remove it. Collaborators
          can edit and can always view the tapestry.
        </Text>
      </div>
      <Text variant="bodySm" style={{ fontWeight: 600 }}>
        Invitation link
      </Text>
      <div className={clsx(styles.embedCode, styles.shareLink)}>
        <Text
          variant="bodySm"
          className={clsx({ [styles.disabled]: !invitation })}
          style={{
            flex: 2,
            textAlign: 'left',
          }}
          lineClamp={2}
        >
          {invitation
            ? link
            : 'Generate a link to invite people to work on this tapestry together.'}
        </Text>
        {isOwner &&
          (invitation ? (
            <Button
              aria-label="Reset link"
              variant="tertiary"
              disabled={loadingInvitation}
              tooltip={{
                side: 'bottom',
                children: 'Reset link',
                align: 'end',
                arrowFollowsAlignment: true,
              }}
              icon="refresh"
              onClick={() => onResettingInvitation()}
            >
              Reset
            </Button>
          ) : (
            <Button
              aria-label="Generate new link"
              disabled={loadingInvitation || creatingInvitation}
              tooltip={{
                side: 'bottom',
                children: 'Generate new link',
                align: 'end',
                arrowFollowsAlignment: true,
              }}
              onClick={() => createInvitation()}
            >
              Create invite link
            </Button>
          ))}
        {invitation && (
          <Button
            aria-label="Copy invite link"
            tooltip={{ side: 'bottom', children: 'Copy invite link' }}
            icon="content_copy"
            onClick={async () => {
              await navigator.clipboard.writeText(link)
              onMessage('Link copied to clipboard.')
            }}
          >
            Copy
          </Button>
        )}
      </div>
    </>
  )
}
