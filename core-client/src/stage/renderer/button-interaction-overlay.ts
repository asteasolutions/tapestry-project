import { Graphics } from 'pixi.js'
import { Store } from '../../lib/store'
import { getPaletteColor } from '../../theme/design-system'
import { ItemViewModel, TapestryViewModel } from '../../view-model'
import { isHoveredItem } from '../utils'

const HOVER_FILL = { color: getPaletteColor('neutral.0'), alpha: 0.2 }

export function isButtonHovered(store: Store<TapestryViewModel>, id: string) {
  const pointerInteraction = store.get('pointerInteraction')
  return (
    pointerInteraction?.action === 'hover' &&
    isHoveredItem(pointerInteraction.target) &&
    pointerInteraction.target.modelId === id
  )
}

export class ButtonInteractionOverlay extends Graphics {
  constructor() {
    super({ label: 'buttonInteraction', eventMode: 'none' })
  }

  update({ position, size }: ItemViewModel['dto'], isHovered: boolean | undefined) {
    this.clear()
    if (!isHovered) return

    this.roundRect(position.x, position.y, size.width, size.height, 8).fill(HOVER_FILL)
  }
}
