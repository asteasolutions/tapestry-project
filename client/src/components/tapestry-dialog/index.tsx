import { trim, uniqueId } from 'lodash-es'
import { useState } from 'react'
import { Input } from 'tapestry-core-client/src/components/lib/input/index'
import { SimpleModal } from 'tapestry-core-client/src/components/lib/modal/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { APIError, getErrorMessage } from '../../errors'
import { useSession } from '../../layouts/session'
import { tapestryPath } from '../../utils/paths'
import { Textarea } from '../textarea'
import styles from './styles.module.css'
import { slugifyString } from 'tapestry-shared/src/utils'
import { slugRegex } from 'tapestry-shared/src/data-transfer/resources/schemas/tapestry'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'

const DESCRIPTION_PLACEHOLDER = "What's this tapestry about? You can add or change this later."
export const INVALID_SLUG_MESSAGE =
  'Tapestry link path should be non-empty and include only Latin letters, digits, hyphens (-), and underscores (_).'

function useTapestryInfo(initial?: Omit<TapestryInfo, 'slug'>) {
  const [info, setInfo] = useState<{
    tapestryInfo: Partial<TapestryInfo>
    clientErrors: { [K in keyof TapestryInfo]?: boolean }
  }>({ tapestryInfo: initial ?? {}, clientErrors: {} })

  const setTapestryInfo = (newTapestryInfo: Partial<TapestryInfo>) => {
    setInfo((oldInfo) => {
      const tapestryInfo = { ...oldInfo.tapestryInfo, ...newTapestryInfo }
      return {
        tapestryInfo,
        clientErrors: {
          title: typeof tapestryInfo.title === 'string' ? !tapestryInfo.title.trim() : undefined,
          slug:
            typeof tapestryInfo.slug === 'string' ? !slugRegex.test(tapestryInfo.slug) : undefined,
        },
      }
    })
  }

  return { ...info, setTapestryInfo }
}

// this assumes only the slug can violate uniqueness in the whole request
export function slugAlreadyExistsError(err: unknown) {
  return (
    err instanceof APIError &&
    err.data.name === 'BadRequestError' &&
    err.data.reason === 'UniqueConstraintViolation' &&
    'This link already exists'
  )
}

export interface TapestryInfo {
  title: string
  slug?: string
  description?: string
}

interface TapestryDialogProps {
  title: string
  submitText: string
  cancelText?: string
  onClose?: () => unknown
  onCancel: () => unknown
  handleSubmit: (tapestryInfo: TapestryInfo) => unknown
  error?: unknown
  tapestryInfo?: Omit<TapestryInfo, 'slug'>
  createSlug?: boolean
}

export function TapestryDialog({
  tapestryInfo: initialTapestryInfo,
  handleSubmit,
  error,
  submitText,
  cancelText = 'Cancel',
  onCancel,
  onClose = onCancel,
  title,
  createSlug,
}: TapestryDialogProps) {
  const [form] = useState(() => uniqueId('form'))
  const username = useSession().user?.username

  const [editingSlug, setEditingSlug] = useState(false)
  const { clientErrors, tapestryInfo, setTapestryInfo } = useTapestryInfo(initialTapestryInfo)
  const { slug } = tapestryInfo
  const slugifiedTitle = slugifyString(trim(tapestryInfo.title))

  const formError = getErrorMessage(error)

  return (
    <SimpleModal
      classes={{ root: styles.modal }}
      title={title}
      cancel={{ text: cancelText, onClick: onCancel }}
      confirm={{ text: submitText, form, disabled: clientErrors.slug || clientErrors.title }}
      onClose={onClose}
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault()
          handleSubmit({
            title: tapestryInfo.title ?? '',
            slug,
            description: tapestryInfo.description,
          })
        }}
      >
        <div>
          <Input
            autoFocus
            label={
              <Text variant="bodySm" className={styles.labelText}>
                Tapestry title
              </Text>
            }
            value={tapestryInfo.title ?? ''}
            onChange={(e) =>
              setTapestryInfo({
                title: e.target.value,
              })
            }
            name="title"
            error={
              clientErrors.title ? 'Give your tapestry a title.' : getErrorMessage(error, 'title')
            }
            className={styles.input}
            typography="body"
          />
          {createSlug && username && !editingSlug && tapestryInfo.title?.trim() && (
            <div className={styles.urlPreview}>
              <Icon icon="link" className={styles.linkIcon} />
              <Text variant="bodyXs">{`${location.origin}${tapestryPath(username, slugifiedTitle || '?')}`}</Text>
              <Button
                variant="tertiary"
                size="small"
                onClick={() => {
                  setEditingSlug(true)
                  setTapestryInfo({ slug: slugifiedTitle })
                }}
                className={styles.editLinkButton}
              >
                Edit
              </Button>
            </div>
          )}
        </div>
        {editingSlug && username && (
          <div>
            <Input
              label={
                <Text className={styles.labelText} variant="bodySm">
                  Tapestry link
                </Text>
              }
              value={slug ?? ''}
              onChange={(e) => {
                setTapestryInfo({ slug: e.target.value })
              }}
              name="slug"
              error={
                clientErrors.slug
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
            <div className={styles.urlPreview}>
              <Icon icon="link" className={styles.linkIcon} />
              <Text variant="bodyXs">
                {`${location.origin}${tapestryPath(username, slug ?? '')}`}
              </Text>
            </div>
          </div>
        )}
        <Textarea
          label={
            <Text variant="bodySm" className={styles.labelText}>
              Description <span className={styles.optional}>(optional)</span>
            </Text>
          }
          placeholder={DESCRIPTION_PLACEHOLDER}
          value={tapestryInfo.description ?? ''}
          rows={4}
          onChange={(e) => setTapestryInfo({ description: e.target.value })}
          onSubmit={(e) => (e.target as HTMLTextAreaElement).form?.requestSubmit()}
          typography="body"
        />
      </form>
      {formError && (
        <Text variant="bodySm" textType="error">
          {formError}
        </Text>
      )}
    </SimpleModal>
  )
}
