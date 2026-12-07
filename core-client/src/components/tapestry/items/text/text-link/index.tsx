import { MarkViewContent, MarkViewProps, ReactMarkViewRenderer } from '@tiptap/react'
import { createContext, useContext } from 'react'
import { IdMap } from 'tapestry-core/src/utils'
import { useTapestryConfig } from '../../..'
import { GroupViewModel, ItemViewModel } from '../../../../../view-model'
import { InternalLink } from '../../../internal-link'

export function elementIdFromLink(
  link: string,
  items: IdMap<ItemViewModel>,
  groups: IdMap<GroupViewModel>,
) {
  const url = new URL(link)
  const elementId = url.searchParams.get('focus')
  const element = elementId && (items[elementId] ?? groups[elementId])
  const currentTapestryPath = `${location.origin}${location.pathname}`.replace(/(\/edit)?$/, '')
  return link.startsWith(currentTapestryPath) && !!element ? elementId : null
}

/** When true, links to elements of the current tapestry are rendered as plain anchors. */
export const PreventInternalLinkHandlingContext = createContext(false)

// Not using URL.parse, because it is not supported by older browsers (e.g. Safari before 18)
function parseUrl(href: string) {
  try {
    return new URL(href, document.baseURI)
  } catch {
    return null
  }
}

interface LinkAttrs {
  href: string
  target: string | null
  rel: string | null
}

/**
 * Renders the link mark of a text item. Links to an element of the current tapestry become
 * router links that focus the element; all other links are rendered as regular anchors.
 */
function TextLink({ mark, editor }: MarkViewProps) {
  const { href, target, rel } = mark.attrs as LinkAttrs
  const preventInternalLinkHandling = useContext(PreventInternalLinkHandlingContext)
  const { useStoreData } = useTapestryConfig()
  const { items, groups } = useStoreData(['items', 'groups'])

  // Resolve the href the same way the browser does for an anchor's `href` property
  const url = parseUrl(href)
  const elementId =
    url && !preventInternalLinkHandling && !editor.isEditable
      ? elementIdFromLink(url.href, items, groups)
      : null

  if (!url || !elementId) {
    return (
      <MarkViewContent as="a" href={href} target={target ?? undefined} rel={rel ?? undefined} />
    )
  }

  return (
    <InternalLink
      to={{ search: url.search }}
      onClick={(e) => {
        // A modified click (e.g. Ctrl/Cmd + click) is left to the browser, which opens a new tab.
        // The modifier check must come first: ProseMirror selects the clicked paragraph on
        // Ctrl/Cmd + click, so the selection is never empty in that case.
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
          return
        }
        // Don't navigate if the user is selecting text inside the link
        if (!editor.state.selection.empty) {
          e.preventDefault()
          return
        }
        // The link focuses the element, so the item's own click handling must not run
        e.stopPropagation()
      }}
    >
      <MarkViewContent />
    </InternalLink>
  )
}

export const textLinkMarkView = ReactMarkViewRenderer(TextLink)
