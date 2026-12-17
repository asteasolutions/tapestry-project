import clsx from 'clsx'
import { IconButton, MenuItemButton } from 'tapestry-core-client/src/components/lib/buttons/index'
import { useKeyboardShortcuts } from 'tapestry-core-client/src/components/lib/hooks/use-keyboard-shortcuts'
import { useSingleChoice } from 'tapestry-core-client/src/components/lib/hooks/use-single-choice'
import { Toolbar } from 'tapestry-core-client/src/components/lib/toolbar/index'
import { useViewportObstruction } from 'tapestry-core-client/src/components/tapestry/hooks/use-viewport-obstruction'
import { useDispatch, useTapestryData } from '../../../pages/tapestry/tapestry-providers'
import { EditorSidePaneType } from '../../../pages/tapestry/view-model'
import { setSidePane } from '../../../pages/tapestry/view-model/store-commands/tapestry'
import { BugReportButton } from './bug-report-button'
import styles from './styles.module.css'

interface HelpToolbarProps {
  className?: string
  onOpenChange?: (isOpen: boolean) => void
}

export function HelpToolbar({ className, onOpenChange }: HelpToolbarProps) {
  const obstruction = useViewportObstruction({ clear: { bottom: true, right: true } })
  const { interactionMode, screenshotMode } = useTapestryData(['interactionMode', 'screenshotMode'])
  const dispatch = useDispatch()
  const [selectedSubmenu, selectSubmenu, closeSubmenu] = useSingleChoice<string>()

  const isOpen = selectedSubmenu === 'help'

  const openSidePane = (type: EditorSidePaneType) => {
    dispatch(setSidePane(type))
    closeSubmenu()
    onOpenChange?.(false)
  }

  useKeyboardShortcuts({
    'shift + Slash': () => dispatch(setSidePane(EditorSidePaneType.Shortcuts, { toggle: true })),
  })

  if (screenshotMode === 'dashboard') {
    return null
  }

  return (
    <Toolbar
      wrapperRef={obstruction.ref}
      isOpen
      className={clsx(className, styles.root)}
      onSubmenuFocusOut={() => {
        closeSubmenu()
        onOpenChange?.(false)
      }}
      selectedSubmenu={selectedSubmenu}
      items={[
        {
          id: 'help',
          ui: {
            element: (
              <IconButton
                icon="help"
                aria-label="Help"
                onClick={() => {
                  selectSubmenu('help')
                  onOpenChange?.(!isOpen)
                }}
                isActive={isOpen}
              />
            ),
            tooltip: { side: 'top', children: 'Help', align: 'end', arrowFollowsAlignment: true },
          },
          direction: 'column',
          submenu: [
            interactionMode === 'edit' && (
              <MenuItemButton
                icon="checklist"
                onClick={() => openSidePane(EditorSidePaneType.FirstSteps)}
              >
                First steps
              </MenuItemButton>
            ),
            <MenuItemButton icon="open_with" onClick={() => openSidePane(EditorSidePaneType.Guide)}>
              Navigation guide
            </MenuItemButton>,
            <MenuItemButton
              icon="keyboard"
              shortcut="?"
              onClick={() => openSidePane(EditorSidePaneType.Shortcuts)}
            >
              Keyboard shortcuts
            </MenuItemButton>,
            'separator',
            <BugReportButton
              onClick={() => {
                selectSubmenu('help')
                onOpenChange?.(!isOpen)
              }}
            />,
          ],
        },
      ]}
    />
  )
}
