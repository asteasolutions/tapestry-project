import { Location } from 'react-router'
import { Store } from '../../lib/store/index'
import { TapestryViewModel } from '../../view-model'
import { focusGroup, focusItems } from '../../view-model/store-commands/viewport'
import { setInteractiveElement } from '../../view-model/store-commands/tapestry'
import { TapestryStageController } from '.'
import { InternalNavigationState, TapestryRouter } from './item-controller'

export class NavigationController implements TapestryStageController {
  private lastLocationKey?: string
  private unsubscribeRouter?: () => void

  constructor(
    private readonly store: Store<TapestryViewModel>,
    private readonly router: TapestryRouter,
  ) {}

  init() {
    this.unsubscribeRouter = this.router.subscribe(({ location }) =>
      this.onLocationChange(location),
    )
    this.store.subscribe('viewport.ready', this.onViewportReady)
    this.onViewportReady()
  }

  dispose() {
    this.unsubscribeRouter?.()
    this.store.unsubscribe(this.onViewportReady)
  }

  private onViewportReady = () => this.onLocationChange(this.router.state.location)

  private onLocationChange({ key, search, state }: Location) {
    if (key === this.lastLocationKey || !this.store.get('viewport.ready')) {
      return
    }
    this.lastLocationKey = key

    const modelId = new URLSearchParams(search).get('focus')
    const { animate, skipFocus } = (state as InternalNavigationState) ?? {}
    if (!modelId || skipFocus) {
      return
    }

    const { items, groups } = this.store.get(['items', 'groups'])
    if (items[modelId]) {
      this.store.dispatch(
        focusItems([modelId], { addToolbarPadding: true, animate }),
        setInteractiveElement({ modelId, modelType: 'item' }),
      )
    } else if (groups[modelId]) {
      this.store.dispatch(focusGroup(modelId, { animate }))
    } else if (modelId === 'all') {
      this.store.dispatch(focusItems(Object.keys(items), { animate }))
    }
  }
}
