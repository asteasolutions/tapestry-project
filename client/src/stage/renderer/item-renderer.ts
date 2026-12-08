import { Graphics } from 'pixi.js'
import { EditableItemViewModel, TapestryEditorStore } from '../../pages/tapestry/view-model'
import { TapestryStage } from 'tapestry-core-client/src/stage'
import {
  ItemRenderer,
  ItemRenderState,
} from 'tapestry-core-client/src/stage/renderer/item-renderer'
import {
  CommentsIndicatorContainer,
  CommentsIndicatorContainerState,
} from './comments-indicator-container'
import { Point } from 'tapestry-core/src/lib/geometry'
import { THEMES } from 'tapestry-core-client/src/theme/themes'
import { TapestryViewModel } from 'tapestry-core-client/src/view-model'
import { MEDIA_ANNOTATION_ITEM_TYPES } from 'tapestry-shared/src/utils'

const COMMENT_INDICATOR_Z_INDEX = 2000

const DEFAULT_ITEM_Z_INDEX = 1

export const ITEM_BORDER_RADIUS = 8

export const COMMENTS_INDICATOR_OFFSET = 4

export class EditorItemRenderer<T extends EditableItemViewModel> extends ItemRenderer<T> {
  private preview = new Graphics({ label: 'preview', zIndex: 0 })
  private commentsIndicator?: CommentsIndicatorContainer
  private screenshotMode?: TapestryViewModel['screenshotMode']

  constructor(store: TapestryEditorStore, stage: TapestryStage, viewModel: T) {
    super(store.as('base'), stage, viewModel)

    this.screenshotMode = store.get('screenshotMode')
    this.pixiContainer.zIndex = DEFAULT_ITEM_Z_INDEX
  }

  private drawPreview(state: ItemRenderState<T>) {
    const {
      viewModel: { previewBounds },
      theme,
    } = state
    if (previewBounds) {
      const { left, top, width, height } = previewBounds

      this.preview
        .clear()
        .roundRect(left, top, width, height, ITEM_BORDER_RADIUS)
        .fill({ color: THEMES[theme].color('background.secondaryInverse'), alpha: 0.25 })

      if (!this.preview.parent) {
        this.pixiContainer.addChild(this.preview)
      }
    } else {
      this.preview.removeFromParent()
    }
  }

  private obtainCommentIndicatorContainerState(
    state: ItemRenderState<T>,
  ): CommentsIndicatorContainerState & { position: Point } {
    const {
      commentThread,
      dto: { size, position },
      inlineCommentsHidden,
    } = state.viewModel

    const bgColor = THEMES[state.theme].color('background.primary')

    return {
      position: {
        x: position.x + size.width - COMMENTS_INDICATOR_OFFSET / state.viewportScale,
        y: position.y - COMMENTS_INDICATOR_OFFSET / state.viewportScale,
      },
      bgColor,
      fgColor: CommentsIndicatorContainer.getDefaultFgColor(bgColor, THEMES[state.theme]),
      commentsCount: commentThread?.size ?? 0,
      inlineCommentsVisible:
        (commentThread?.inlineCommentsCount ?? 0) > 0 && state.isInteractive
          ? !inlineCommentsHidden
          : null,
    }
  }

  private updateCommentIndicator(state: ItemRenderState<T>) {
    const indicatorState = this.obtainCommentIndicatorContainerState(state)

    const isShownByMediaAnnotations =
      state.isInteractive && MEDIA_ANNOTATION_ITEM_TYPES.includes(state.viewModel.dto.type)

    if (
      (indicatorState.commentsCount === 0 && !state.isInteractive) ||
      this.screenshotMode ||
      isShownByMediaAnnotations
    ) {
      if (!this.commentsIndicator) {
        return
      }
      this.commentsIndicator.visible = false
    } else {
      if (!this.commentsIndicator) {
        this.commentsIndicator = new CommentsIndicatorContainer(
          indicatorState,
          'bottom-right',
          state.viewModel,
          this.dropShadow,
          { zIndex: COMMENT_INDICATOR_Z_INDEX },
        )
      } else {
        this.commentsIndicator.visible = true
        this.commentsIndicator.update(indicatorState)
      }

      if (
        this.pixiContainer.parent &&
        (!this.commentsIndicator.parent ||
          this.commentsIndicator.parent !== this.pixiContainer.parent)
      ) {
        // They are inserted here so that they appear above all items
        this.pixiContainer.parent.addChild(this.commentsIndicator)
      }

      this.commentsIndicator.position = indicatorState.position
      this.commentsIndicator.scale.set(1 / state.viewportScale)
    }
  }

  protected doRender(state: ItemRenderState<T>): void {
    super.doRender(state)
    this.drawPreview(state)
    this.updateCommentIndicator(state)
  }

  dispose(): void {
    this.commentsIndicator?.destroy()
    super.dispose()
  }
}
