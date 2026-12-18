import { TapestryDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../../../services/rest-resources'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import shareDialogStyles from '../styles.module.css'
import styles from './styles.module.css'
import { Options, StylesConfig } from 'react-select'
import { Select, SelectOption } from '../../select'
import { useSession } from '../../../layouts/session'
import { Icon } from 'tapestry-core-client/src/components/lib/icon/index'
import { tapestryShareLink } from '../../../utils/paths'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import clsx from 'clsx'
import { useState } from 'react'
import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal/index'

const VISIBILITY_DESCRIPTION_CLASS = 'visibility-description'

const VISIBILITY_DESCRIPTIONS = {
  private: {
    title: 'Only owner and collaborators',
    description: 'Visible to just you and the people you add as collaborators.',
    icon: 'lock',
  },
  link: {
    title: 'Anyone with the link',
    description:
      'Anyone who has the link can view, no account needed. It isn’t listed anywhere unless the Tapestries team features it in the Gallery.',
    icon: 'link',
  },
} as const

type Option = SelectOption<TapestryDto['visibility']>

function VisibilityLabel({ type, isMenu }: { type: TapestryDto['visibility']; isMenu?: boolean }) {
  return (
    <>
      <Text variant="bodySm" className={styles.visibilityOptionTitle}>
        {VISIBILITY_DESCRIPTIONS[type].title}
      </Text>
      {isMenu && (
        <Text variant="bodyXs" className={VISIBILITY_DESCRIPTION_CLASS} component="div">
          {VISIBILITY_DESCRIPTIONS[type].description}
        </Text>
      )}
    </>
  )
}

const VISIBILITY_OPTIONS: Options<Option> = [
  {
    value: 'private',
    label: <VisibilityLabel type="private" isMenu />,
  },
  {
    value: 'link',
    label: <VisibilityLabel type="link" isMenu />,
  },
]

export function getSelectVisibilityStyles<V>(
  descriptionClass: string,
  menuAlignment: 'left' | 'right',
): StylesConfig<V, false> {
  return {
    menu: (styles) => ({
      ...styles,
      whiteSpace: 'initial',
      padding: '8px',
      border: '1px solid var(--theme-border-subtle)',
      boxShadow: 'none',
      [menuAlignment]: 0,
      width: 'max-content',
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
    option: (defaultStyles, { isSelected }) => ({
      ...defaultStyles,
      display: 'block',
      borderRadius: '8px',
      backgroundColor: isSelected ? 'var(--theme-background-hover)' : defaultStyles.backgroundColor,
      [`& .${descriptionClass}`]: {
        color: 'var(--theme-text-disabled)',
      },
      [`&:active .${descriptionClass}`]: {
        color: 'var(--theme-text-primary-inverse)',
      },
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
  }
}

interface GeneralAccessProps {
  tapestry: TapestryDto
  reloadingTapestry: boolean
  onMessage: (message: string) => void
  onTapestryLinkEdit: () => void
  reloadTapestry: () => void
}

export function GeneralAccess({
  tapestry,
  reloadingTapestry,
  onMessage,
  onTapestryLinkEdit,
  reloadTapestry,
}: GeneralAccessProps) {
  const [confirmingRestriction, setConfirmingRestriction] = useState(false)

  const { perform: updateVisibility, loading: updatingVisibility } = useAsyncAction(
    async ({ signal }, visibility: TapestryDto['visibility']) => {
      await resource('tapestries').update({ id: tapestry.id }, { visibility }, {}, { signal })
      onMessage(`Tapestry visibility set to "${VISIBILITY_DESCRIPTIONS[visibility].title}"`)
      reloadTapestry()
    },
  )

  const isFeatured = tapestry.featured
  const isOwner = useSession().user?.id === tapestry.ownerId

  const visibility = tapestry.visibility
  const tapestryLink = tapestryShareLink(tapestry.owner!.username, tapestry.slug)

  async function copyTapestryLink() {
    await navigator.clipboard.writeText(tapestryLink)
    onMessage('Link copied to clipboard')
  }

  return (
    <div className={styles.root}>
      <Text component="div" style={{ fontWeight: 600 }}>
        Who can view this tapestry
      </Text>
      <div className={styles.dropdownRow}>
        <Icon
          icon={VISIBILITY_DESCRIPTIONS[visibility].icon}
          className={styles.visibilityIcon}
          component="div"
        />
        <div>
          <Select
            isDisabled={!isOwner || updatingVisibility || reloadingTapestry}
            className={styles.visibilityDropdown}
            value={visibility}
            options={VISIBILITY_OPTIONS}
            formatOptionLabel={(option, { context }) =>
              context === 'value' ? <VisibilityLabel type={option.value} /> : option.label
            }
            onChange={(opt) => {
              if (!opt) return
              // Restricting a featured tapestry removes it from the Gallery, so ask first
              if (opt.value === 'private' && isFeatured) {
                setConfirmingRestriction(true)
              } else {
                void updateVisibility(opt.value)
              }
            }}
            theme={{ colors: { primary: 'var(--theme-background-brand)' } }}
            styles={getSelectVisibilityStyles<Option>(VISIBILITY_DESCRIPTION_CLASS, 'left')}
          />
          <Text component="div" variant="bodyXs" className={styles.currentVisibilityDescription}>
            {VISIBILITY_DESCRIPTIONS[visibility].description}
          </Text>
        </div>
      </div>
      <Text component="div" style={{ fontWeight: 600 }}>
        Viewing link
      </Text>
      <div className={clsx(shareDialogStyles.embedCode, shareDialogStyles.shareLink)}>
        <Text
          variant="bodySm"
          style={{
            flex: 1,
            textAlign: 'left',
          }}
          lineClamp={2}
        >
          {tapestryLink}
        </Text>
        {isOwner && (
          <Button
            aria-label="Edit tapestry link"
            className={styles.button}
            variant="tertiary"
            tooltip={{
              side: 'bottom',
              children: 'Edit tapestry link',
            }}
            icon="edit"
            onClick={onTapestryLinkEdit}
          >
            Edit
          </Button>
        )}
        <Button
          aria-label="Copy tapestry link"
          className={styles.button}
          tooltip={{
            side: 'bottom',
            children: 'Copy tapestry link',
            align: 'end',
            arrowFollowsAlignment: true,
          }}
          icon="content_copy"
          onClick={copyTapestryLink}
        >
          Copy
        </Button>
      </div>
      {confirmingRestriction && (
        <SimpleModal
          title="Remove from the Gallery?"
          cancel={{ onClick: () => setConfirmingRestriction(false) }}
          confirm={{
            text: 'Make private',
            variant: 'primary-negative',
            onClick: () => {
              setConfirmingRestriction(false)
              void updateVisibility('private')
            },
          }}
        >
          <Text>
            This tapestry is featured in the public Gallery. If you make it private, it will leave
            the Gallery immediately, and only an admin can feature it again.
          </Text>
        </SimpleModal>
      )}
    </div>
  )
}
