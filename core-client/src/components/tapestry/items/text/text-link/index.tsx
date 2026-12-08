import { MarkViewContent, MarkViewProps, ReactMarkViewRenderer } from '@tiptap/react'
import { createContext, useContext } from 'react'
import { IdMap, isHTTPURL } from 'tapestry-core/src/utils'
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

export const PreventInternalLinkHandlingContext = createContext(false)

interface LinkAttrs {
  href: string
  target: string | null
  rel: string | null
}

function TextLink({ mark, editor }: MarkViewProps) {
  const { href, target, rel } = mark.attrs as LinkAttrs
  const preventInternalLinkHandling = useContext(PreventInternalLinkHandlingContext)
  const { useStoreData } = useTapestryConfig()
  const { items, groups } = useStoreData(['items', 'groups'])

  const link = href.startsWith('?') ? `${location.origin}${location.pathname}${href}` : href
  const elementId =
    isHTTPURL(link) && !preventInternalLinkHandling && !editor.isEditable
      ? elementIdFromLink(link, items, groups)
      : null

  if (!elementId) {
    return (
      <MarkViewContent as="a" href={href} target={target ?? undefined} rel={rel ?? undefined} />
    )
  }

  return (
    <InternalLink
      to={{ search: new URL(link).search }}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
          return
        }
        if (!editor.state.selection.empty) {
          e.preventDefault()
          return
        }
        e.stopPropagation()
      }}
    >
      <MarkViewContent />
    </InternalLink>
  )
}

export const textLinkMarkView = ReactMarkViewRenderer(TextLink)
