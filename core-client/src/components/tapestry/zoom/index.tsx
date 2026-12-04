import clsx from 'clsx'
import { Toolbar } from '../../../../src/components/lib/toolbar/index'
import { useViewportObstruction } from '../hooks/use-viewport-obstruction'
import { useZoomToolbarItems, useZoomToolbarSubmenu } from '../hooks/use-zoom-toolbar-items'
import styles from './styles.module.css'
import { useTapestryConfig } from '..'

interface ZoomControlsProps {
  className?: string
}

export function ZoomToolbar({ className }: ZoomControlsProps) {
  const obstruction = useViewportObstruction({ clear: { bottom: true, right: true } })

  const { useStoreData } = useTapestryConfig()
  const screenshotMode = useStoreData('screenshotMode')

  const submenu = useZoomToolbarSubmenu()
  const [selectedSubmenu, , closeSubmenu] = submenu
  const items = useZoomToolbarItems(
    ['zoom-out', 'zoom-in', 'zoom-to-fit'],
    ['guide', 'shortcuts', 'separator', 'start-presentation', 'fullscreen'],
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
