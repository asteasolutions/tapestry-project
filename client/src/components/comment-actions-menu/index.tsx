import clsx from 'clsx'
import { IconButton, MenuItemButton } from 'tapestry-core-client/src/components/lib/buttons/index'
import { useOutsideClick } from 'tapestry-core-client/src/components/lib/hooks/use-outside-click'
import { Toolbar } from 'tapestry-core-client/src/components/lib/toolbar/index'
import { useCreateShareUrl } from '../../hooks/use-create-share-url'
import { useDispatch } from '../../pages/tapestry/tapestry-providers'
import { setSnackbar } from '../../pages/tapestry/view-model/store-commands/tapestry'
import styles from './styles.module.css'

const scrollIntoView = (element: HTMLElement | null) =>
  element?.scrollIntoView({ block: 'nearest' })

interface CommentActionsMenuProps {
  linkParams?: Record<string, string>
  onEdit?: () => unknown
  onDelete?: () => unknown
  disabled?: boolean
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
  className?: string
}

export function CommentActionsMenu({
  linkParams,
  onEdit,
  onDelete,
  disabled,
  isOpen,
  setIsOpen,
  className,
}: CommentActionsMenuProps) {
  const dispatch = useDispatch()
  const createShareUrl = useCreateShareUrl()

  const containerRef = useOutsideClick<HTMLDivElement>(() => {
    if (isOpen) {
      setIsOpen(false)
    }
  })

  if (!onEdit && !onDelete && !linkParams) {
    return null
  }

  return (
    <div
      className={clsx(styles.root, className)}
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
    >
      <IconButton
        size="small"
        icon="more_vert"
        aria-label="More actions"
        className={styles.trigger}
        disabled={disabled}
        isActive={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        tooltip={isOpen ? undefined : { side: 'bottom', children: 'Options' }}
      />
      <Toolbar
        isOpen={isOpen}
        className={styles.menu}
        direction="column"
        wrapperRef={scrollIntoView}
        items={[
          onEdit && (
            <MenuItemButton
              icon="edit"
              onClick={() => {
                setIsOpen(false)
                onEdit()
              }}
            >
              Edit
            </MenuItemButton>
          ),
          onDelete && (
            <MenuItemButton
              icon="delete"
              variant="negative"
              onClick={() => {
                setIsOpen(false)
                onDelete()
              }}
            >
              Delete
            </MenuItemButton>
          ),
          linkParams && (
            <MenuItemButton
              icon="share"
              onClick={async () => {
                setIsOpen(false)
                await navigator.clipboard.writeText(
                  createShareUrl(() => new URLSearchParams(linkParams)),
                )
                dispatch(setSnackbar('Link copied!'))
              }}
            >
              Share
            </MenuItemButton>
          ),
        ]}
      />
    </div>
  )
}
