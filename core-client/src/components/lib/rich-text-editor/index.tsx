import { Editor, EditorContent, FocusPosition, MarkViewRenderer, useEditor } from '@tiptap/react'
import clsx from 'clsx'
import { mapValues } from 'lodash-es'
import { MouseEventHandler, useEffect, useLayoutEffect, useRef } from 'react'
import {
  Controls,
  createSelectionState,
  getExtensions,
  getSelectionCommands,
  SelectionCommands,
  SelectionState,
} from 'tapestry-core/src/tiptap'
import { PropsWithStyle } from '..'
import styles from './styles.module.css'

export interface RichTextEditorApi extends SelectionCommands {
  editor: () => Editor
  text: () => string
  selectionText: () => string
  focus: (pos?: FocusPosition) => unknown
}

function getRichTextEditorApi(
  editor: Editor,
  onSelectionChanged?: (state: SelectionState) => unknown,
): RichTextEditorApi {
  return {
    ...mapValues(getSelectionCommands(editor), (command) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (...args: any[]) => {
        // @ts-expect-error command is of union type and typescript can not infer its argument type
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        command(...args)
        editor.chain().focus(null, { scrollIntoView: false }).run()
        onSelectionChanged?.(createSelectionState(editor))
      }
    }),
    editor: () => editor,
    text: () => editor.getText(),
    selectionText: () =>
      editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to),
    focus: (pos = null) => editor.chain().focus(pos, { scrollIntoView: false }).run(),
  }
}

export type RichTextEditorEvents<C extends Controls = Controls> = {
  onChange?: (value: string) => unknown
  onBlur?: () => unknown
  onCreate?: (editor: Editor) => unknown
  onSelectionChanged?: (state: SelectionState) => unknown
  onClick?: MouseEventHandler<HTMLDivElement>
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => unknown
} & (C['link'] extends undefined ? unknown : { onCreateLink?: () => boolean })

export interface RichTextEditorProps<C extends Controls = Controls> extends PropsWithStyle {
  value: string
  isEditable: boolean
  apiRef?: React.RefObject<RichTextEditorApi | undefined>
  placeholder?: string
  events?: RichTextEditorEvents<C>
  controls?: C
  linkMarkView?: MarkViewRenderer
}

export function RichTextEditor({
  value,
  isEditable,
  style,
  apiRef,
  placeholder,
  events,
  className,
  controls,
  linkMarkView,
}: RichTextEditorProps) {
  const eventsRef = useRef(events)
  eventsRef.current = events
  const editor = useEditor(
    {
      extensions: getExtensions({
        placeholder,
        onCreateLink: () => eventsRef.current?.onCreateLink?.() ?? true,
        controls,
        linkMarkView,
      }),
      content: value,
      editable: isEditable,
      parseOptions: {
        preserveWhitespace: true,
      },
      onSelectionUpdate: ({ editor }) => {
        eventsRef.current?.onSelectionChanged?.(createSelectionState(editor))
      },
      onCreate: ({ editor }) => {
        eventsRef.current?.onCreate?.(editor)
      },
      onUpdate: ({ editor }) => {
        eventsRef.current?.onChange?.(editor.getHTML())
      },
      onBlur: () => eventsRef.current?.onBlur?.(),
    },
    [isEditable],
  )

  useLayoutEffect(() => {
    if (!apiRef || editor.isDestroyed) {
      return
    }

    const api = getRichTextEditorApi(editor, (state) =>
      eventsRef.current?.onSelectionChanged?.(state),
    )
    const clearApi = () => {
      if (apiRef.current === api) {
        apiRef.current = undefined
      }
    }
    apiRef.current = api
    editor.on('destroy', clearApi)

    return () => {
      editor.off('destroy', clearApi)
      clearApi()
    }
  }, [editor, apiRef])

  useEffect(() => {
    if (!editor.isDestroyed && value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false })
    }
  }, [editor, value])

  return (
    <div
      style={style}
      className={clsx(styles.root, className)}
      onKeyDownCapture={(e) => {
        events?.onKeyDown?.(e)
        e.stopPropagation()
      }}
      onPaste={(e) => e.stopPropagation()}
      onCopy={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={eventsRef.current?.onClick}
    >
      <EditorContent editor={editor} className="content" />
    </div>
  )
}
