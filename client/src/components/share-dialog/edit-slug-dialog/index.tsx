import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal/index'
import styles from './styles.module.css'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { IconButton } from 'tapestry-core-client/src/components/lib/buttons'
import { useState } from 'react'
import { slugRegex } from 'tapestry-shared/src/data-transfer/resources/schemas/tapestry'
import { parseSlugError } from '../../tapestry-dialog'
import { useSession } from '../../../layouts/session'
import { tapestryPath } from '../../../utils/paths'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../../../services/rest-resources'
import { useNavigate } from 'react-router'
import { TapestryLinkInput } from '../../tapestry-link-input'
import { TapestryDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry'

export interface EditSlugDialogProps {
  onClose: () => void
  onGoBack: (message?: string) => void
  tapestryData: Pick<TapestryDto, 'visibility' | 'slug' | 'id'>
  hasCollaborators: boolean
}

export function EditSlugDialog({
  onClose,
  onGoBack,
  tapestryData: { slug: oldSlug, id, visibility },
  hasCollaborators,
}: EditSlugDialogProps) {
  const { user } = useSession()
  const username = user?.username

  const { perform: update, error } = useAsyncAction(({ signal }, slug: string) =>
    resource('tapestries').update({ id }, { slug }, {}, { signal }),
  )

  const [slug, setSlug] = useState(oldSlug)
  const slugClientError = !slugRegex.test(slug)

  const navigate = useNavigate()

  const submitSlug = async () => {
    await update(slug)
    if (window.location.pathname.startsWith(tapestryPath(username!, oldSlug))) {
      await navigate(tapestryPath(username!, slug, 'edit'))
    } else {
      onGoBack('Tapestry link updated')
    }
  }

  return (
    <SimpleModal
      title={
        <div className={styles.titleContainer}>
          <IconButton onClick={() => onGoBack()} aria-label="Go back" icon="arrow_back" />
          <Text variant="h6">Change viewing link</Text>
        </div>
      }
      onClose={onClose}
      cancel={{ onClick: onGoBack, text: 'Keep the old link' }}
      confirm={{
        onClick: submitSlug,
        text: 'Change link',
        disabled: slug === oldSlug || slugClientError,
      }}
      classes={{ root: styles.root }}
    >
      {(visibility === 'link' || hasCollaborators) && (
        <div className={styles.warningContainer}>
          <Icon component="div" icon="warning" />
          <Text variant="bodySm">
            This tapestry is shared, so people may already have the old link. Links that are
            embedded on other sites or posted elsewhere will also change.
          </Text>
        </div>
      )}
      <TapestryLinkInput
        label={
          <Text style={{ fontWeight: 600 }} variant="bodySm">
            Tapestry link
          </Text>
        }
        username={username!}
        value={slug}
        onChange={setSlug}
        name="slug"
        error={parseSlugError(slugClientError, error)}
      />
    </SimpleModal>
  )
}
