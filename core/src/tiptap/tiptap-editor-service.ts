import { generateHTML, generateJSON } from '@tiptap/html'
import { difference, uniq } from 'lodash-es'
import { Extensions, getSchema, JSONContent } from '@tiptap/core'
import { EditorState } from '@tiptap/pm/state'
import { Node, Schema, Attrs } from '@tiptap/pm/model'
import { Change, ChangeSet, simplifyChanges } from '@tiptap/pm/changeset'
import { StepMap } from '@tiptap/pm/transform'
import {
  getExtensions,
  TEXT_ITEM_EXTENSIONS_MASK,
  TiptapExtensionsMask,
} from 'tapestry-core/src/tiptap'
import { ANNOTATION_EXTENSION_ID_ATTR, AnnotationExtension } from './annotation-extension'

const MAX_DETAILED_CHANGE_SIZE = 2500
const SEARCH_CONTEXT_LENGTH = 20

function blockText(block: Node) {
  return block.textBetween(0, block.content.size, undefined, '\n')
}

function findRangeByText(previousDoc: Node, doc: Node, from: number, to: number, change: Change) {
  const { fromA, toA, fromB, toB } = change
  const isLargeChange = Math.max(toA - fromA, toB - fromB) > MAX_DETAILED_CHANGE_SIZE
  //in large changes take 20 chars before and after and the highlight itself, otherwise only the highlight
  const contextLength = isLargeChange ? SEARCH_CONTEXT_LENGTH : 0
  const $from = previousDoc.resolve(from)
  const start = $from.parentOffset
  const contextStart = Math.max(0, start - contextLength)
  const searched = blockText($from.parent).slice(contextStart, start + to - from + contextLength)

  //search inside the change
  const matches: number[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return
    const text = blockText(node)
    for (let i = text.indexOf(searched); i !== -1; i = text.indexOf(searched, i + 1)) {
      const match = pos + 1 + i + start - contextStart
      if (match >= fromB && match + to - from <= toB) {
        matches.push(match)
      }
    }
  })
  //decide
  return matches.length === 1 ? { from: matches[0], to: matches[0] + to - from } : null
}

export class TiptapEditorService {
  private schema: Schema
  private state: EditorState
  private extensions: Extensions

  constructor(html: string, extensionsMask: TiptapExtensionsMask) {
    this.extensions = getExtensions({ controls: extensionsMask, onCreateLink: () => false })
    this.schema = getSchema(this.extensions)
    this.state = EditorState.create({ doc: this.parse(html), schema: this.schema })
  }

  private parse(html: string) {
    return Node.fromJSON(
      this.schema,
      generateJSON(html, this.extensions, { preserveWhitespace: true }),
    )
  }

  textBetween(from: number, to: number) {
    const { doc } = this.state
    return to <= doc.content.size ? doc.textBetween(from, to, '\n') : null
  }

  setMark(markName: string, from: number, to: number, attrs: Attrs) {
    const mark = this.schema.marks[markName].create(attrs)
    const tr = this.state.tr.addMark(from, to, mark)

    this.state = this.state.apply(tr)
    return this
  }

  unsetMark(markName: string, attrs?: Attrs) {
    const mark = attrs ? this.schema.marks[markName].create(attrs) : this.schema.marks[markName]
    const tr = this.state.tr.removeMark(0, this.state.doc.content.size, mark)

    this.state = this.state.apply(tr)
    return this
  }

  restoreMissingMarks(markName: string, previousHtml: string) {
    const markType = this.schema.marks[markName]
    const previousDoc = this.parse(previousHtml)
    const { doc, tr } = this.state

    const currentIds = new Set<unknown>()
    doc.descendants((node) => {
      node.marks.filter((m) => m.type === markType).forEach((m) => currentIds.add(m.attrs.id))
    })

    const stepMap = new StepMap([0, previousDoc.content.size, doc.content.size])
    const changes = simplifyChanges(
      ChangeSet.create(previousDoc).addSteps(doc, [stepMap], null).changes,
      doc,
    )

    const mapRange = (from: number, to: number) => {
      let [newFrom, newTo] = [from, to]
      for (const change of changes) {
        const { fromA, toA, fromB, toB } = change
        //the whole highlight was replaced or deleted
        if (toA > fromA && fromA <= from && toA >= to) {
          return findRangeByText(previousDoc, doc, from, to, change)
        }
        //the change was before the highlight
        if (toA <= from) {
          newFrom = from + toB - toA
        } else if (fromA < from) {
          newFrom = toB
        } else if (fromA === from) {
          newFrom = fromB
        }
        //where does it end to
        if (toA < to || (toA === to && fromA < toA)) {
          newTo = to + toB - toA
        } else if (fromA < to) {
          newTo = fromB
        }
      }
      return newFrom < newTo ? { from: newFrom, to: newTo } : null
    }

    previousDoc.descendants((node, pos) => {
      node.marks
        .filter((m) => m.type === markType && !currentIds.has(m.attrs.id))
        .forEach((mark) => {
          const range = mapRange(pos, pos + node.nodeSize)
          if (range) {
            tr.addMark(range.from, range.to, mark)
          }
        })
    })

    this.state = this.state.apply(tr)
    return tr.docChanged
  }

  updateMarks(markName: string, update: (attrs: Attrs) => Attrs) {
    const markType = this.schema.marks[markName]
    const tr = this.state.tr

    this.state.doc.descendants((node, pos) => {
      const from = pos
      const to = pos + node.nodeSize

      node.marks
        .filter((m) => m.type === markType && m.type.name === markName)
        .forEach((mark) => {
          tr.removeMark(from, to, mark)
          tr.addMark(from, to, markType.create(update(mark.attrs)))
        })
    })

    this.state = this.state.apply(tr)
    return this
  }

  updateLinks(updateHref: (href: string) => string) {
    return this.updateMarks('link', (attrs) =>
      typeof attrs.href === 'string' ? { ...attrs, href: updateHref(attrs.href) } : attrs,
    )
  }

  toHTML() {
    return generateHTML(this.state.doc.toJSON() as JSONContent, this.extensions)
  }
}

export function setHTMLAnnotation(html: string, from: number, to: number, annotationId: string) {
  return new TiptapEditorService(html, TEXT_ITEM_EXTENSIONS_MASK)
    .setMark(AnnotationExtension.name, from, to, {
      id: annotationId,
    })
    .toHTML()
}

export function removeHTMLAnnotation(html: string, annotationId: string) {
  return new TiptapEditorService(html, TEXT_ITEM_EXTENSIONS_MASK)
    .unsetMark(AnnotationExtension.name, {
      id: annotationId,
    })
    .toHTML()
}

export function restoreHTMLAnnotations(html: string, previousHtml: string) {
  if (!previousHtml.includes(ANNOTATION_EXTENSION_ID_ATTR)) {
    return html
  }
  const service = new TiptapEditorService(html, TEXT_ITEM_EXTENSIONS_MASK)
  return service.restoreMissingMarks(AnnotationExtension.name, previousHtml)
    ? service.toHTML()
    : html
}

export function getHTMLTextBetween(html: string, from: number, to: number) {
  return new TiptapEditorService(html, TEXT_ITEM_EXTENSIONS_MASK).textBetween(from, to)
}

// Removes the annotations which are no longer in the database
export function removeDeletedHTMLAnnotations(html: string, existingIds: string[]) {
  const matches = html.matchAll(new RegExp(`${ANNOTATION_EXTENSION_ID_ATTR}="([^"]+)"`, 'g'))
  const ids = uniq([...matches].map(([, id]) => id))
  return difference(ids, existingIds).reduce((acc, id) => removeHTMLAnnotation(acc, id), html)
}

export function removeAllHTMLAnnotations(html: string) {
  return new TiptapEditorService(html, TEXT_ITEM_EXTENSIONS_MASK)
    .unsetMark(AnnotationExtension.name)
    .toHTML()
}

export function updateHTMLLinks(html: string, updateHref: (href: string) => string) {
  return new TiptapEditorService(html, TEXT_ITEM_EXTENSIONS_MASK).updateLinks(updateHref).toHTML()
}
