import clsx from 'clsx'
import { noop } from 'lodash-es'
import { useNavigate } from 'react-router'
import { IconButton } from 'tapestry-core-client/src/components/lib/buttons/index'
import { useKeyboardShortcuts } from 'tapestry-core-client/src/components/lib/hooks/use-keyboard-shortcuts'
import { Toolbar } from 'tapestry-core-client/src/components/lib/toolbar/index'
import { useViewportObstruction } from 'tapestry-core-client/src/components/tapestry/hooks/use-viewport-obstruction'
import {
  useZoomToolbarItems,
  useZoomToolbarSubmenu,
} from 'tapestry-core-client/src/components/tapestry/hooks/use-zoom-toolbar-items'
import { useTapestryPath } from '../../../hooks/use-tapestry-path'
import { useTapestryData } from '../../../pages/tapestry/tapestry-providers'
import { BugReportButton } from './bug-report-button'
import styles from './styles.module.css'

interface ZoomControlsProps {
  className?: string
}

export function ZoomToolbar({ className }: ZoomControlsProps) {
  const obstruction = useViewportObstruction({ clear: { bottom: true, right: true } })
  const { userAccess, interactionMode, hideEditControls, screenshotMode } = useTapestryData([
    'userAccess',
    'interactionMode',
    'hideEditControls',
    'screenshotMode',
  ])

  const canEdit = userAccess === 'edit'
  const navigate = useNavigate()
  const tapestryPathWithToggledMode = useTapestryPath(interactionMode === 'edit' ? 'view' : 'edit')
  const toggleMode = canEdit ? () => navigate(tapestryPathWithToggledMode) : noop

  useKeyboardShortcuts({
    ...(!hideEditControls && { KeyE: toggleMode }),
  })

  const submenu = useZoomToolbarSubmenu()
  const [selectedSubmenu, , closeSubmenu] = submenu
  const items = useZoomToolbarItems(
    [
      'zoom-out',
      'zoom-in',
      'zoom-to-fit',
      canEdit && {
        element: (
          <IconButton
            icon={interactionMode === 'edit' ? 'visibility' : 'edit'}
            aria-label={interactionMode === 'edit' ? 'Preview' : 'Edit'}
            onClick={() => {
              toggleMode()
              closeSubmenu()
            }}
            disabled={!!hideEditControls}
          />
        ),
        tooltip: {
          side: 'top',
          children: interactionMode === 'edit' ? 'Viewer mode' : 'Author mode',
        },
      },
    ],
    [
      <BugReportButton onClick={() => closeSubmenu()} />,
      'separator',
      'guide',
      'shortcuts',
      'separator',
      'start-presentation',
      'fullscreen',
    ],
    submenu,
  )

  if (screenshotMode === 'dashboard') {
    return null
  }

  return (
    <Toolbar
      wrapperRef={obstruction.ref}
      isOpen
      className={clsx(className, styles.root)}
      onSubmenuFocusOut={closeSubmenu}
      selectedSubmenu={selectedSubmenu}
      items={items}
    />
  )
}
