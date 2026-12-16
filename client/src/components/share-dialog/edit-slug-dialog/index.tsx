import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal/index'
import styles from './styles.module.css'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { IconButton } from 'tapestry-core-client/src/components/lib/buttons'
import { Input } from 'tapestry-core-client/src/components/lib/input'
import { useState } from 'react'
import { slugRegex } from 'tapestry-shared/src/data-transfer/resources/schemas/tapestry'
import { INVALID_SLUG_MESSAGE, slugAlreadyExistsError } from '../../tapestry-dialog'
import { getErrorMessage } from '../../../errors'
import { useSession } from '../../../layouts/session'
import { tapestryPath, tapestryShareLink } from '../../../utils/paths'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../../../services/rest-resources'
import { useNavigate } from 'react-router'
import { TapestryDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry'

export interface EditSlugDialogProps {
  onClose: () => void
  onGoBack: () => void
  tapestryData: Pick<TapestryDto, 'visibility' | 'slug' | 'id'>
}

export function EditSlugDialog({
  onClose,
  onGoBack,
  tapestryData: { slug: oldSlug, id, visibility },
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
    await navigate(tapestryPath(username!, slug, 'edit'))
  }

  return (
    <SimpleModal
      title={
        <div className={styles.titleContainer}>
          <IconButton onClick={onGoBack} aria-label="Go back" icon="arrow_back" />
          <Text variant="h6">People with access</Text>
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
      {visibility === 'link' && (
        <div className={styles.warningContainer}>
          <Icon component="div" icon="warning" />
          <Text variant="bodySm">
            This tapestry is shared, so people may already have the old link. Links that are
            embedded on other sites or posted elsewhere will also change.
          </Text>
        </div>
      )}
      <Input
        label={
          <Text style={{ fontWeight: 600 }} variant="bodySm">
            Tapestry link
          </Text>
        }
        value={slug}
        onChange={(e) => setSlug(e.target.value)}
        name="slug"
        error={
          slugClientError
            ? INVALID_SLUG_MESSAGE
            : slugAlreadyExistsError(error) ||
              getErrorMessage(error, 'slug', {
                invalid: INVALID_SLUG_MESSAGE,
              }) ||
              undefined
        }
        className={styles.input}
        typography="body"
      />
      {!slugClientError && (
        <div className={styles.urlPreview}>
          <Icon icon="link" className={styles.linkIcon} />
          <Text variant="bodyXs">{tapestryShareLink(username!, slug)}</Text>
        </div>
      )}
    </SimpleModal>
  )
}
