import { TapestryStage } from '..'
import { Store } from '../../lib/store'
import { ItemViewModel, TapestryViewModel } from '../../view-model'
import { ButtonInteractionOverlay, obtainButtonState } from './button-interaction-overlay'
import { ItemRenderer, ItemRenderState } from './item-renderer'

export class ActionButtonRenderer<I extends ItemViewModel> extends ItemRenderer<I> {
  private interactionOverlay = new ButtonInteractionOverlay()

  constructor(store: Store<TapestryViewModel>, stage: TapestryStage, viewModel: I) {
    super(store, stage, viewModel)
    this.pixiContainer.addChild(this.interactionOverlay)
  }

  protected obtainRenderState(
    viewModel: I,
    store: Store<TapestryViewModel>,
    stage: TapestryStage,
  ): ItemRenderState<I> {
    return {
      ...super.obtainRenderState(viewModel, store, stage),
      buttonState: obtainButtonState(store, viewModel.dto.id),
    }
  }

  protected doRender(state: ItemRenderState<I>): void {
    super.doRender(state)
    this.interactionOverlay.update(
      state.viewModel.dto,
      this.thumbnail.visible ? state.buttonState : null,
    )
  }
}
