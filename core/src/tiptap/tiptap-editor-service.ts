import { generateHTML, generateJSON } from '@tiptap/html'
import { Extensions, getSchema, JSONContent } from '@tiptap/core'
import { EditorState } from '@tiptap/pm/state'
import { Node, Schema, Attrs } from '@tiptap/pm/model'
import {
  getExtensions,
  TEXT_ITEM_EXTENSIONS_MASK,
  TiptapExtensionsMask,
} from 'tapestry-core/src/tiptap'
import { AnnotationExtension } from './annotation-extension'

export class TiptapEditorService {
  private schema: Schema
  private state: EditorState
  private extensions: Extensions

  constructor(html: string, extensionsMask: TiptapExtensionsMask) {
    this.extensions = getExtensions({ controls: extensionsMask, onCreateLink: () => false })
    this.schema = getSchema(this.extensions)
    const doc = Node.fromJSON(this.schema, generateJSON(html, this.extensions))
    this.state = EditorState.create({ doc, schema: this.schema })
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

export function removeAllHTMLAnnotations(html: string) {
  return new TiptapEditorService(html, TEXT_ITEM_EXTENSIONS_MASK)
    .unsetMark(AnnotationExtension.name)
    .toHTML()
}

export function updateHTMLLinks(html: string, updateHref: (href: string) => string) {
  return new TiptapEditorService(html, TEXT_ITEM_EXTENSIONS_MASK).updateLinks(updateHref).toHTML()
}
