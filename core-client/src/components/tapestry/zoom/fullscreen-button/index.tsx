import { useSyncExternalStore } from 'react'
import { MenuItemButton } from 'tapestry-core-client/src/components/lib/buttons'

interface FullscreenButtonProps {
  onClick?: () => unknown
}

function subscribeToFullscreenChange(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange)
  return () => document.removeEventListener('fullscreenchange', onChange)
}

export function FullscreenButton({ onClick }: FullscreenButtonProps) {
  const isFullscreen = useSyncExternalStore(
    subscribeToFullscreenChange,
    () => !!document.fullscreenElement,
  )

  return (
    <MenuItemButton
      icon={isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
      aria-label="Toggle fullscreen"
      disabled={!document.fullscreenEnabled}
      onClick={() => {
        void (isFullscreen
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen({ navigationUI: 'hide' }))
        onClick?.()
      }}
    >
      Toggle Fullscreen
    </MenuItemButton>
  )
}
