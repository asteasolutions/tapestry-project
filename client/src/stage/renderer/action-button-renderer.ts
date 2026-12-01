import { TapestryStage } from 'tapestry-core-client/src/stage'
import { Store } from 'tapestry-core-client/src/lib/store'
import { TapestryViewModel } from 'tapestry-core-client/src/view-model'
import { ItemRenderState } from 'tapestry-core-client/src/stage/renderer/item-renderer'
import {
  ButtonInteractionOverlay,
  obtainButtonState,
} from 'tapestry-core-client/src/stage/renderer/button-interaction-overlay'
import { EditableItemViewModel, TapestryEditorStore } from '../../pages/tapestry/view-model'
import { EditorItemRenderer } from './item-renderer'

export class EditorActionButtonRenderer<
  T extends EditableItemViewModel,
> extends EditorItemRenderer<T> {
  private interactionOverlay = new ButtonInteractionOverlay()

  constructor(
    private editorStore: TapestryEditorStore,
    stage: TapestryStage,
    viewModel: T,
  ) {
    super(editorStore, stage, viewModel)
    this.pixiContainer.addChild(this.interactionOverlay)
  }

  protected obtainRenderState(
    viewModel: T,
    store: Store<TapestryViewModel>,
    stage: TapestryStage,
  ): ItemRenderState<T> {
    // In edit mode the button is edited like any other item, so it doesn't react to the pointer
    const isEditMode = this.editorStore.get('interactionMode') === 'edit'
    return {
      ...super.obtainRenderState(viewModel, store, stage),
      buttonState: isEditMode ? null : obtainButtonState(store, viewModel.dto.id),
    }
  }

  protected doRender(state: ItemRenderState<T>): void {
    super.doRender(state)
    this.interactionOverlay.update(
      state.viewModel.dto,
      this.thumbnail.visible ? state.buttonState : null,
    )
  }
}
