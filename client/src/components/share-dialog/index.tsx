import { useState } from 'react'
import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { resource } from '../../services/rest-resources'
import { LoadingIndicator } from '../loading-indicator'
import { Modal } from 'tapestry-core-client/src/components/lib/modal/index'
import { TabPanel } from 'tapestry-core-client/src/components/lib/tab-panel/index'
import styles from './styles.module.css'
import { EmbedTab } from './embed-tab'
import { PermissionsPreview } from './permissions-preview'
import { Snackbar } from 'tapestry-core-client/src/components/lib/snackbar/index'
import { EditSlugDialog } from './edit-slug-dialog'
import { GeneralAccess } from './general-access'
import { InvitationLinkSection } from './invitation-link-section'
import { ForkingPermissions } from './forking-permissions'
import { noop } from 'lodash'
import { ResetInvitationDialog } from './reset-invitation-dialog'
import { PermissionsDialog } from './permissions-dialog'

export interface ShareDialogProps {
  tapestryId: string
  onClose: () => void
}

export function ShareDialog({ tapestryId, onClose }: ShareDialogProps) {
  const [selectedTab, setSelectedTab] = useState<'share' | 'embed' | null>(null)
  const [snackbarText, setSnackbarText] = useState<string>()

  const {
    data: tapestry,
    loading,
    reload: reloadTapestry,
  } = useAsync(
    ({ signal }) =>
      resource('tapestries').read({ id: tapestryId }, { include: ['owner'] }, { signal }),
    [tapestryId],
    { clearDataOnReload: false },
  )

  const {
    data: peopleWithAccessList,
    reload: reloadPeopleWithAccess,
    loading: loadingPeopleWithAccess,
  } = useAsync(
    ({ signal }) =>
      resource('tapestryAccess').list(
        { filter: { 'tapestryId:eq': tapestryId }, include: ['user'] },
        { signal },
      ),
    [tapestryId],
    { clearDataOnReload: false },
  )

  const [editingSlug, setEditingSlug] = useState(false)
  const [resettingInvitation, setResettingInvitation] = useState(false)
  const [editingPermissions, setEditingPermissions] = useState(false)

  if (editingSlug && tapestry) {
    return (
      <EditSlugDialog
        onClose={onClose}
        onGoBack={(message) => {
          if (message) {
            setSnackbarText(message)
          }
          setEditingSlug(false)
        }}
        tapestryData={tapestry}
        hasCollaborators={(peopleWithAccessList?.data ?? []).length > 0}
      />
    )
  }

  if (resettingInvitation && tapestry) {
    return (
      <ResetInvitationDialog
        onClose={onClose}
        onGoBack={(message) => {
          if (message) {
            setSnackbarText(message)
          }
          setResettingInvitation(false)
        }}
        tapestryId={tapestry.id}
      />
    )
  }

  if (editingPermissions && (peopleWithAccessList?.data ?? []).length >= 1) {
    return (
      <PermissionsDialog
        peopleWithAccess={peopleWithAccessList?.data ?? []}
        ownerId={tapestry?.ownerId ?? ''}
        onClose={onClose}
        onGoBack={() => setEditingPermissions(false)}
        reloadPeopleWithAccess={() => reloadPeopleWithAccess(noop)}
        loadingPeopleWithAccess={loadingPeopleWithAccess}
      />
    )
  }

  if (tapestry && !selectedTab) {
    setSelectedTab('share')
  }

  return (
    <Modal title={`Share "${tapestry?.title}"`} onClose={onClose} classes={{ root: styles.root }}>
      <TabPanel
        tabs={{ share: 'Share', embed: 'Embed' }}
        selected={selectedTab}
        onSelect={setSelectedTab}
      />
      <div className={styles.content}>
        {!tapestry || !peopleWithAccessList || loadingPeopleWithAccess ? (
          <LoadingIndicator className={styles.loading} />
        ) : (
          <>
            {selectedTab === 'share' && (
              <>
                <GeneralAccess
                  tapestry={tapestry}
                  onMessage={setSnackbarText}
                  reloadTapestry={() => reloadTapestry(noop)}
                  reloadingTapestry={loading}
                  onTapestryLinkEdit={() => setEditingSlug(true)}
                />
                <hr className={styles.separator} />
                <InvitationLinkSection
                  tapestry={tapestry}
                  onMessage={setSnackbarText}
                  onResettingInvitation={() => setResettingInvitation(true)}
                />
                <PermissionsPreview
                  tapestry={tapestry}
                  peopleWithAccess={peopleWithAccessList.data}
                  onViewAll={() => setEditingPermissions(true)}
                />
                <hr className={styles.separator} />
                <ForkingPermissions tapestry={tapestry} onMessage={setSnackbarText} />
              </>
            )}
            {selectedTab === 'embed' && (
              <EmbedTab tapestry={tapestry} onMessage={setSnackbarText} />
            )}
          </>
        )}
      </div>
      <Snackbar
        value={snackbarText ? { content: snackbarText } : undefined}
        onChange={() => setSnackbarText(undefined)}
      />
    </Modal>
  )
}
