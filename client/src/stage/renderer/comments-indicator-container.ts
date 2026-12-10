import { Container, ContainerOptions, Graphics, NineSliceSprite, Text } from 'pixi.js'
import { LiteralColor } from 'tapestry-core/src/lib/string'
import { DESIGN_SYSTEM } from 'tapestry-core-client/src/theme/design-system'
import { Theme } from 'tapestry-core-client/src/theme/themes'
import Color from 'color'
import { ShadowNineSlice } from 'tapestry-core-client/src/stage/renderer/shadow-texture-cache'
import { ViewContainer } from 'tapestry-core-client/src/stage/renderer/tapestry-element-renderer'
import { TapestryElementViewModel } from 'tapestry-core-client/src/view-model'
import { IconName } from 'tapestry-core-client/src/components/lib/icon'

export const COMMENT_INDICATOR_HEIGHT = 40
const COMMENTS_BUTTON_PADDING = 8
const BORDER_RADIUS = 8
const TOGGLE_BUTTON_PADDING = 12

function getPixiIcon(icon: IconName, x?: number) {
  return new Text({
    text: icon,
    resolution: 4,
    anchor: {
      x: 0,
      y: 0.5,
    },
    style: {
      fontFamily: 'Material Symbols Outlined',
      fontSize: '16px',
    },
    x,
    y: COMMENT_INDICATOR_HEIGHT / 2 + 3,
  })
}

export interface CommentsIndicatorContainerState {
  bgColor: LiteralColor
  fgColor: LiteralColor
  commentsCount: number
  // null means there are no inline comments so we shouldn't show the button
  inlineCommentsVisible?: boolean | null
}

type CommentsIndicatorAnchor = 'bottom-right' | 'center'

export class CommentsIndicatorContainer extends ViewContainer {
  private state: CommentsIndicatorContainerState
  private textContainer: Container = new Container()
  private commentsIndicatorBackground = new Graphics()
  private commentsButtonContainer: Container
  private commentsCountText: Text
  private chatIcon: Text
  private separator: Graphics
  private visibilityButtonContainer: Container
  private visibilityOnIcon: Text
  private visibilityOffIcon: Text
  private anchor: CommentsIndicatorAnchor
  private dropShadow?: NineSliceSprite

  constructor(
    state: CommentsIndicatorContainerState,
    anchor: CommentsIndicatorAnchor,
    viewModel: TapestryElementViewModel,
    private dropShadowTexture?: ShadowNineSlice,
    containerOpts: ContainerOptions = {},
  ) {
    super(viewModel, containerOpts)
    this.state = state
    this.anchor = anchor

    this.commentsIndicatorBackground.y = this.textContainer.y =
      this.anchorOffset * COMMENT_INDICATOR_HEIGHT
    this.addChild(this.commentsIndicatorBackground)
    this.addChild(this.textContainer)

    this.chatIcon = getPixiIcon('chat_bubble')

    const { fontFamily, fontSize } = DESIGN_SYSTEM.typography.bodySm

    this.commentsCountText = new Text({
      resolution: 4,
      anchor: {
        x: 0,
        y: 0.5,
      },
      style: {
        fontFamily,
        fontSize,
      },
      x: this.chatIcon.width + COMMENTS_BUTTON_PADDING / 2,
      y: COMMENT_INDICATOR_HEIGHT / 2,
    })
    this.commentsButtonContainer = new Container({
      label: 'commentsIndicator',
      interactiveChildren: false,
      eventMode: 'static',
    })
    this.commentsButtonContainer.addChild(this.commentsCountText)
    this.commentsButtonContainer.addChild(this.chatIcon)
    this.textContainer.addChild(this.commentsButtonContainer)

    this.separator = new Graphics()
      .rect(0, 10, 1, COMMENT_INDICATOR_HEIGHT - 20)
      .fill(state.fgColor)
    this.textContainer.addChild(this.separator)

    this.visibilityButtonContainer = new Container({
      label: 'commentsVisibilityToggle',
      interactiveChildren: false,
      eventMode: 'static',
    })
    this.visibilityOnIcon = getPixiIcon('visibility', TOGGLE_BUTTON_PADDING)
    this.visibilityOffIcon = getPixiIcon('visibility_off', TOGGLE_BUTTON_PADDING)
    this.visibilityButtonContainer.addChild(this.visibilityOnIcon)
    this.visibilityButtonContainer.addChild(this.visibilityOffIcon)
    this.textContainer.addChild(this.visibilityButtonContainer)

    this.updateVisibilityButton(state.inlineCommentsVisible)
    this.renderCommentIndicator(state.commentsCount)
    this.updateFgColor()
    this.updateBgColor()
  }

  update(newState: CommentsIndicatorContainerState) {
    const {
      commentsCount,
      bgColor,
      fgColor,
      inlineCommentsVisible: commentsVisibilityToggle,
    } = newState

    // TODO: use some function here which recieves the callbacks and calls them on prop change
    const oldState = this.state
    this.state = newState

    if (commentsCount !== oldState.commentsCount) {
      this.renderCommentIndicator(commentsCount)
    }

    if (bgColor !== oldState.bgColor) {
      this.updateBgColor(bgColor)
    }

    if (fgColor !== oldState.fgColor) {
      this.updateFgColor(fgColor)
    }

    if (commentsVisibilityToggle !== oldState.inlineCommentsVisible) {
      this.updateVisibilityButton(commentsVisibilityToggle)
    }
  }

  get anchorOffset() {
    return this.anchor === 'bottom-right' ? -1 : -1 / 2
  }

  public static getDefaultFgColor(bgColor: LiteralColor, theme: Theme) {
    return Color(bgColor).isLight() === (theme.name === 'light')
      ? theme.color('text.primary')
      : theme.color('text.primaryInverse')
  }

  private updateFgColor(color: LiteralColor = this.state.fgColor) {
    this.commentsCountText.style.fill = color
    this.chatIcon.style.fill = color
  }

  private updateBgColor(color: LiteralColor = this.state.bgColor) {
    this.commentsIndicatorBackground.tint = color
  }

  private updateVisibilityButton(visibility?: boolean | null) {
    this.separator.visible = this.visibilityButtonContainer.visible =
      typeof visibility === 'boolean'
    this.visibilityOnIcon.visible = !!visibility
    this.visibilityOffIcon.visible = !visibility
    this.renderCommentIndicator()
  }

  private renderCommentIndicator(count: number = this.state.commentsCount) {
    this.commentsCountText.text =
      count === 0 ? ' Comment' : ` ${count} Comment${count === 1 ? '' : 's'}`
    this.separator.x = this.commentsButtonContainer.width + COMMENTS_BUTTON_PADDING
    this.visibilityButtonContainer.x = this.separator.x + this.separator.width

    const calculatedWidth =
      COMMENTS_BUTTON_PADDING + this.textContainer.width + TOGGLE_BUTTON_PADDING

    this.textContainer.x = this.anchorOffset * calculatedWidth + COMMENTS_BUTTON_PADDING
    this.commentsIndicatorBackground.x = this.anchorOffset * calculatedWidth

    this.commentsIndicatorBackground.clear()
    this.commentsIndicatorBackground
      .roundRect(0, 0, calculatedWidth, COMMENT_INDICATOR_HEIGHT, BORDER_RADIUS)
      .fill({ color: 'white' })

    this.commentsButtonContainer.hitArea = this.commentsButtonContainer
      .getLocalBounds()
      .rectangle.pad(
        COMMENTS_BUTTON_PADDING,
        (COMMENT_INDICATOR_HEIGHT - this.commentsButtonContainer.height) / 2,
      )
    this.visibilityButtonContainer.hitArea = this.visibilityButtonContainer
      .getLocalBounds()
      .rectangle.pad(
        TOGGLE_BUTTON_PADDING,
        (COMMENT_INDICATOR_HEIGHT - this.visibilityButtonContainer.height) / 2,
      )

    this.renderDropShadow()
  }

  private renderDropShadow() {
    if (!this.dropShadowTexture) {
      return
    }
    if (this.dropShadow) {
      this.dropShadow.destroy()
    }
    const { texture, inset } = this.dropShadowTexture
    const { x, y, width, height } = this.commentsIndicatorBackground
    const shadowSprite = new NineSliceSprite({
      texture,
      leftWidth: inset,
      topHeight: inset,
      rightWidth: inset,
      bottomHeight: inset,
    })
    shadowSprite.x = -inset + BORDER_RADIUS + x
    shadowSprite.y = -inset + BORDER_RADIUS + y
    shadowSprite.width = width + inset
    shadowSprite.height = height + inset
    this.addChildAt(shadowSprite, 0)

    this.dropShadow = shadowSprite
  }
}
