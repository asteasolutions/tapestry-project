import { Mark, mergeAttributes } from '@tiptap/core'
import { Fragment, MarkType, Node, Slice } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'

export interface AnnotationExtensionOptions {
  HTMLAttributes: Record<string, unknown>
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    annotation: {
      setAnnotation: (note: string) => ReturnType
      unsetAnnotation: () => ReturnType
    }
  }
}

export const ANNOTATION_EXTENSION_ID_ATTR = 'data-annotation-id'

function removeMark(fragment: Fragment, type: MarkType): Fragment {
  const nodes: Node[] = []
  fragment.forEach((node) => {
    nodes.push(
      node.isText
        ? node.mark(type.removeFromSet(node.marks))
        : node.copy(removeMark(node.content, type)),
    )
  })
  return Fragment.from(nodes)
}

export const AnnotationExtension = Mark.create<AnnotationExtensionOptions>({
  name: 'annotation',
  // This allows annotations to overlap
  excludes: '',

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute(ANNOTATION_EXTENSION_ID_ATTR),
        renderHTML: ({ id }: { id?: string | null }) =>
          id ? { [ANNOTATION_EXTENSION_ID_ATTR]: id } : {},
      },
    }
  },

  parseHTML() {
    return [{ tag: `span[${ANNOTATION_EXTENSION_ID_ATTR}]` }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0]
  },

  addProseMirrorPlugins() {
    const type = this.type
    let lastCopied: { original: Slice; stripped: Slice } | undefined
    return [
      new Plugin({
        props: {
          transformCopied: (slice) => {
            const stripped = new Slice(
              removeMark(slice.content, type),
              slice.openStart,
              slice.openEnd,
            )
            lastCopied = { original: slice, stripped }
            return stripped
          },
          transformPasted: (slice) =>
            lastCopied && slice.eq(lastCopied.stripped) ? lastCopied.original : slice,
        },
      }),
    ]
  },

  addCommands() {
    return {
      setAnnotation:
        (id) =>
        ({ chain }) =>
          chain().setMark(this.name, { id }).run(),
      unsetAnnotation:
        () =>
        ({ chain }) =>
          chain().unsetMark(this.name).run(),
    }
  },
})
