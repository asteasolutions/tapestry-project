import { Graphics } from 'pixi.js'
import { Store } from '../../lib/store'
import { getPaletteColor } from '../../theme/design-system'
import { ItemViewModel, TapestryViewModel } from '../../view-model'
import { isHoveredItem } from '../utils'
import { ButtonState } from './item-renderer'

const FILL_COLORS: Record<ButtonState, { color: string; alpha: number }> = {
  hover: { color: getPaletteColor('neutral.0'), alpha: 0.2 },
  pressed: { color: getPaletteColor('neutral.1000'), alpha: 0.1 },
}

export function obtainButtonState(store: Store<TapestryViewModel>, id: string): ButtonState | null {
  if (store.get('pressedItemId') === id) return 'pressed'

  const pointerInteraction = store.get('pointerInteraction')
  const isHovered =
    pointerInteraction?.action === 'hover' &&
    isHoveredItem(pointerInteraction.target) &&
    pointerInteraction.target.modelId === id

  return isHovered ? 'hover' : null
}

export class ButtonInteractionOverlay extends Graphics {
  constructor() {
    super({ label: 'buttonInteraction', eventMode: 'none' })
  }

  update({ position, size }: ItemViewModel['dto'], state: ButtonState | null | undefined) {
    this.clear()
    if (!state) return

    this.roundRect(position.x, position.y, size.width, size.height, 8).fill(FILL_COLORS[state])
  }
}
