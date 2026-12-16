import { Modal } from 'tapestry-core-client/src/components/lib/modal/index'
import styles from './styles.module.css'
import { IconButton } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../../../services/rest-resources'
import { TapestryAccessDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry-access'
import { useSession } from '../../../layouts/session'
import { Avatar } from '../../avatar'
import { fullName } from '../../../model/data/utils'
import { Select, SelectOption } from '../../select'
import { Options } from 'react-select'
import { Snackbar } from 'tapestry-core-client/src/components/lib/snackbar'
import { useState } from 'react'

type PermissionValue = 'edit' | 'view' | 'none'

const PERMISSIONS_OPTIONS: Options<SelectOption<PermissionValue>> = [
  {
    value: 'edit',
    label: (
      <>
        <Text variant="bodySm" className={styles.permissionsOptionTitle}>
          Editor
        </Text>
        <Text variant="bodyXs" className={styles.permissionsOptionDescription} component="div">
          Can view and edit the tapestry
        </Text>
      </>
    ),
  },
  {
    value: 'view',
    label: (
      <>
        <Text variant="bodySm" className={styles.permissionsOptionTitle}>
          Viewer
        </Text>
        <Text variant="bodyXs" className={styles.permissionsOptionDescription} component="div">
          Can view, but not edit
        </Text>
      </>
    ),
  },
  {
    value: 'none',
    label: (
      <Text
        variant="bodySm"
        className={styles.permissionsOptionTitle}
        textType="error"
        component="div"
      >
        Remove access
      </Text>
    ),
  },
]

export interface PermissionsDialogProps {
  peopleWithAccess: TapestryAccessDto[]
  ownerId: string
  loadingPeopleWithAccess: boolean
  onGoBack: () => void
  onClose: () => void
  reloadPeopleWithAccess: () => void
}

export function PermissionsDialog({
  peopleWithAccess,
  ownerId,
  loadingPeopleWithAccess,
  onClose,
  onGoBack,
  reloadPeopleWithAccess,
}: PermissionsDialogProps) {
  const [snackbarText, setSnackbarText] = useState<string>()

  const { trigger: updatePermission, loading: updating } = useAsyncAction(
    async ({ signal }, { id, access }: { id: string; access: PermissionValue }) => {
      if (access === 'none') {
        await resource('tapestryAccess').destroy({ id }, { signal })
        setSnackbarText('User access removed')
      } else {
        await resource('tapestryAccess').update(
          { id },
          { canEdit: access === 'edit' },
          {},
          { signal },
        )
        setSnackbarText('User access updated')
      }
      reloadPeopleWithAccess()
    },
  )

  const isOwner = useSession().user?.id === ownerId

  return (
    <Modal
      title={
        <div className={styles.titleContainer}>
          <IconButton onClick={() => onGoBack()} aria-label="Go back" icon="arrow_back" />
          <Text variant="h6">People with access</Text>
        </div>
      }
      onClose={onClose}
      classes={{ root: styles.root }}
    >
      <div className={styles.peopleWithAccessList}>
        {peopleWithAccess.map((p) => (
          <div className={styles.peopleWithAccessListRow} key={p.id}>
            <div className={styles.peopleWithAccessListRowAvatarContainer}>
              <Avatar user={p.user!} />
              <Text variant="bodySm" style={{ fontWeight: 600 }}>
                {fullName(p.user!)}
              </Text>
            </div>
            {p.id === ownerId ? (
              <Text
                variant="bodyXs"
                style={{ color: 'var(--theme-text-tertiary)', paddingRight: '4px' }}
              >
                Owner
              </Text>
            ) : (
              isOwner && (
                <Select<PermissionValue>
                  isDisabled={updating || loadingPeopleWithAccess}
                  menuPosition="fixed"
                  closeMenuOnScroll={() => true}
                  options={PERMISSIONS_OPTIONS}
                  formatOptionLabel={(option, { context }) =>
                    context === 'value' ? (
                      <Text variant="bodySm" className={styles.permissionsOptionTitle}>
                        {option.value === 'edit' ? 'Editor' : 'Viewer'}
                      </Text>
                    ) : (
                      option.label
                    )
                  }
                  value={p.canEdit ? 'edit' : 'view'}
                  onChange={(o) => {
                    const newValue = o?.value
                    if (newValue && (p.canEdit ? 'edit' : 'view') === newValue) {
                      return
                    }

                    if (o?.value) {
                      updatePermission({ id: p.id, access: o.value })
                    }
                  }}
                  styles={{
                    menu: (styles) => ({
                      ...styles,
                      whiteSpace: 'initial',
                      padding: '8px',
                      border: '1px solid var(--theme-border-subtle)',
                      boxShadow: 'none',
                      width: 'max-content',
                      right: 0,
                      maxWidth: '430px',
                    }),
                    menuList: (styles) => ({
                      ...styles,
                      gap: '8px',
                      padding: 0,
                    }),
                    singleValue: (styles) => ({
                      ...styles,
                      fontWeight: 600,
                    }),
                    option: (styles, { isSelected }) => ({
                      ...styles,
                      display: 'block',
                      borderRadius: '8px',
                      backgroundColor: isSelected
                        ? 'var(--theme-background-hover)'
                        : styles.backgroundColor,
                    }),
                    valueContainer: (styles) => ({
                      ...styles,
                      padding: '2px 0',
                    }),
                    dropdownIndicator: (styles) => ({
                      ...styles,
                      padding: 0,
                      paddingLeft: '5px',
                    }),
                  }}
                />
              )
            )}
          </div>
        ))}
      </div>
      <Snackbar
        value={snackbarText ? { content: snackbarText } : undefined}
        onChange={() => setSnackbarText(undefined)}
      />
    </Modal>
  )
}
