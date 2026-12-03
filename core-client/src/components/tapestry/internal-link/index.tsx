import { Link, LinkProps } from 'react-router'
import { InternalNavigationState } from '../../../stage/controller/item-controller'

export type InternalLinkProps = Omit<LinkProps, 'state'>

const linkState = { timestamp: Date.now() } satisfies InternalNavigationState

export function InternalLink({ onClick, ...props }: InternalLinkProps) {
  return (
    <Link
      {...props}
      state={linkState}
      onClick={(event) => {
        onClick?.(event)
        // In case the click was modified do not update the timpestamp. This is to prevent the following scenario:
        // 1. Click on an item from the search result - the timestamp gets updated and the item gets focused
        // 2. ctrl/cmd click on another item from the search results
        //   2.1. browser opens a new tab
        //   2.2. without this check the timestamp will get updated
        // 3. Activate another item - the app rerenders and the item selected in point 1 stays selected,
        //    since the useFocusedElement hook gets re-rendered
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return
        }

        linkState.timestamp = Date.now()
      }}
    />
  )
}
