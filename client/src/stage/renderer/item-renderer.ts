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
import { clamp } from 'lodash'
import { MEDIA_ANNOTATION_ITEM_TYPES } from 'tapestry-core-client/src/view-model/utils'

const DEFAULT_ITEM_Z_INDEX = 1

export const ITEM_BORDER_RADIUS = 8

export const COMMENTS_INDICATOR_OFFSET = 4
const MIN_COMMENT_INDICATOR_SCALE = 1
const MAX_COMMENT_INDICATOR_SCALE = 3

export function getCommentIndicatorScale(viewportScale = 1) {
  return clamp(1 / viewportScale, MIN_COMMENT_INDICATOR_SCALE, MAX_COMMENT_INDICATOR_SCALE)
}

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
    } = state.viewModel

    const bgColor = THEMES[state.theme].color('background.primary')

    return {
      position: {
        x: position.x + size.width - COMMENTS_INDICATOR_OFFSET,
        y: position.y - COMMENTS_INDICATOR_OFFSET,
      },
      bgColor,
      fgColor: CommentsIndicatorContainer.getDefaultFgColor(bgColor, THEMES[state.theme]),
      commentsCount: commentThread?.size ?? 0,
    }
  }

  private updateCommentIndicator(state: ItemRenderState<T>) {
    const indicatorState = this.obtainCommentIndicatorContainerState(state)

    const isShownByMediaAnnotations =
      state.isInteractive && MEDIA_ANNOTATION_ITEM_TYPES.includes(state.viewModel.dto.type)

    if (indicatorState.commentsCount === 0 || this.screenshotMode || isShownByMediaAnnotations) {
      if (!this.commentsIndicator) {
        return
      }
      this.commentsIndicator.visible = false
    } else {
      if (!this.commentsIndicator) {
        this.commentsIndicator = new CommentsIndicatorContainer(indicatorState, 'bottom-right')
        this.pixiContainer.addChild(this.commentsIndicator)
      } else {
        this.commentsIndicator.visible = true
        this.commentsIndicator.update(indicatorState)
      }
      this.commentsIndicator.position = indicatorState.position
      this.commentsIndicator.scale.set(getCommentIndicatorScale(state.viewportScale))
    }
  }

  protected doRender(state: ItemRenderState<T>): void {
    super.doRender(state)
    this.drawPreview(state)
    this.updateCommentIndicator(state)
  }
}
