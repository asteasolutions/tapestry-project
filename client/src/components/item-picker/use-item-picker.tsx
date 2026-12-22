import { useState } from 'react'
import { ItemPicker, ItemPickerProps } from '.'
import { createPortal } from 'react-dom'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Icon } from 'tapestry-core-client/src/components/lib/icon/index'
import { useKeyboardShortcuts } from 'tapestry-core-client/src/components/lib/hooks/use-keyboard-shortcuts'

type UseItemPickerProps = Omit<ItemPickerProps, 'initialSelection'> & {
  onClose?: () => void
}

export function useItemPicker({ onClose, ...itemPickerProps }: UseItemPickerProps) {
  const [initialSelection, setInitialSelection] = useState<string[] | null>(null)

  function open(initialSelection: string[] = []) {
    setInitialSelection(initialSelection)
  }

  function close() {
    setInitialSelection(null)
    onClose?.()
  }

  // We want to capture the escape key before other handlers (like the item toolbar)
  useKeyboardShortcuts(
    {
      Escape: () => {
        // If the picker is not opened return true so that the event's propagation is not stopped
        if (!initialSelection) {
          return true
        }
        close()
      },
    },
    undefined,
    true,
  )

  const itemPickerContainer = document.querySelector('#item-picker')
  const itemPicker =
    initialSelection && itemPickerContainer
      ? createPortal(
          <ItemPicker initialSelection={initialSelection} {...itemPickerProps} />,
          itemPickerContainer,
          'item-picker',
        )
      : null

  const doneButtonContainer = document.querySelector('#titlebar-action-buttons')
  const doneButton =
    initialSelection && doneButtonContainer
      ? createPortal(
          <Button aria-label="Done" onClick={close} className="titlebar-action-done">
            Done <Icon icon="check_circle" />
          </Button>,
          doneButtonContainer,
          'done-button',
        )
      : null

  return { open, close, ui: [itemPicker, doneButton], isOpen: !!initialSelection }
}
