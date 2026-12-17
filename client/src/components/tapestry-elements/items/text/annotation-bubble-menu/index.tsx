import { isTextSelection } from '@tiptap/react'
import { BubbleMenu, BubbleMenuProps } from '@tiptap/react/menus'
import { useCallback, useRef, useState } from 'react'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { APIError } from '../../../../../errors'
import styles from './styles.module.css'
import editorStyles from '../styles.module.css'
import 'tapestry-core/src/tiptap/decorations-map-extension'
import {
  useDispatch,
  useTapestryData,
  useTapestryDataSyncCommands,
} from '../../../../../pages/tapestry/tapestry-providers'
import {
  setPendingAnnotation,
  setSidePane,
  setSnackbar,
} from '../../../../../pages/tapestry/view-model/store-commands/tapestry'
import { EditorSidePaneType } from '../../../../../pages/tapestry/view-model'
import { RichTextEditorApi } from 'tapestry-core-client/src/components/lib/rich-text-editor'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../../../../../services/rest-resources'

export const BUBBLE_MENU_PLUGIN_KEY = 'bubbleMenu'
export const PENDING_ANNOTATION_DECORATION_KEY = 'pendingAnnotation'

export interface AnnotationBubbleMenuProps {
  editorAPI: React.RefObject<RichTextEditorApi | undefined>
  itemId: string
}

export function AnnotationBubbleMenu({ editorAPI, itemId }: AnnotationBubbleMenuProps) {
  const [wasAdding, setWasAdding] = useState(false)
  const dispatch = useDispatch()
  const pendingAnnotation = useTapestryData('pendingAnnotation')
  const isAdding = pendingAnnotation?.itemId === itemId

  const bubbleMenuRef = useRef<HTMLDivElement>(null)
  const editor = editorAPI.current?.editor()

  const { reload, flush } = useTapestryDataSyncCommands()

  const { trigger: createHighlight, loading: creatingHighlight } = useAsyncAction(
    async ({ signal }, from: number, to: number, quote: string) => {
      try {
        await flush()
        const { id: annotationId } = await resource('annotations').create(
          { itemId, from, to, quote, annotationType: 'text', isHighlight: true },
          undefined,
          { signal },
        )
        await new Promise((res) => reload({ items: [itemId] }, undefined, () => res(true)))
        dispatch(setSidePane({ type: EditorSidePaneType.ItemAnnotations, data: { annotationId } }))
      } catch (error) {
        reload({ items: [itemId] })
        dispatch(
          setSnackbar({
            content:
              error instanceof APIError && error.data.name === 'BadRequestError'
                ? error.message
                : 'Error while creating highlight',
            variant: 'error',
          }),
        )
      } finally {
        editorAPI.current?.editor().commands.setMeta(BUBBLE_MENU_PLUGIN_KEY, 'hide')
        window.getSelection()?.removeAllRanges()
      }
    },
  )

  if (wasAdding !== isAdding) {
    if (!isAdding) {
      editor?.commands.removeDecorationsFromMap(PENDING_ANNOTATION_DECORATION_KEY)
    }
    setWasAdding(isAdding)
  }

  // from node_modules/@tiptap/extension-bubble-menu/src/bubble-menu-plugin.ts - BubbleMenuView
  const shouldShow = useCallback<NonNullable<BubbleMenuProps['shouldShow']>>(
    ({ view, state, from, to }) => {
      const { doc, selection } = state

      // Sometime check for `empty` is not enough.
      // Doubleclick an empty paragraph returns a node size of 2.
      // So we check also for an empty text size.
      const isEmptyTextBlock = !doc.textBetween(from, to).length && isTextSelection(selection)

      const domSelectionFocusNode = window.getSelection()?.focusNode
      const hasEditorFocus =
        (domSelectionFocusNode && view.dom.contains(domSelectionFocusNode)) ||
        bubbleMenuRef.current?.contains(document.activeElement)

      if (!hasEditorFocus || selection.empty || isEmptyTextBlock) {
        return false
      }

      return true
    },
    [],
  )

  if (!editor) {
    return
  }

  const getEditorSelection = (decorationKey: string) => {
    const editor = editorAPI.current?.editor()
    if (!editor) return

    editor.commands.setMeta(BUBBLE_MENU_PLUGIN_KEY, 'hide')
    editor.commands.addSelectionToDecorationsMap(decorationKey, {
      class: editorStyles.pendingAnnotation,
    })
    window.getSelection()?.removeAllRanges()

    const { from, to } = editor.state.selection
    return { from, to, quote: editor.state.doc.textBetween(from, to, '\n') }
  }

  return (
    <BubbleMenu
      editor={editor}
      className={styles.root}
      pluginKey={BUBBLE_MENU_PLUGIN_KEY}
      data-captures-pointer-events
      appendTo={document.querySelector<HTMLElement>(`[data-model-id="${itemId}"]`) ?? undefined}
      style={{
        transform: 'scale(calc(1 / var(--scale)))',
        transformOrigin: '100% 0',
      }}
      options={{
        placement: 'bottom-end',
      }}
      ref={bubbleMenuRef}
      shouldShow={shouldShow}
    >
      <Button
        icon="format_ink_highlighter"
        aria-label="Highlight selection"
        variant="tertiary"
        className={styles.menuButton}
        disabled={creatingHighlight}
        onClick={() => {
          const { from, to } = editor.state.selection
          void createHighlight(from, to, editor.state.doc.textBetween(from, to, '\n'))
        }}
        tooltip={{ children: 'Highlight selection', side: 'bottom' }}
      >
        Highlight
      </Button>
      <Button
        icon="add_comment"
        aria-label="Annotate selection"
        variant="tertiary"
        className={styles.menuButton}
        disabled={creatingHighlight}
        onClick={() => {
          const selection = getEditorSelection(PENDING_ANNOTATION_DECORATION_KEY)
          if (!selection) return

          dispatch(
            setPendingAnnotation({
              itemId,
              ...selection,
              annotationType: 'text',
              isHighlight: false,
            }),
            setSidePane(EditorSidePaneType.ItemAnnotations),
          )
        }}
        tooltip={{ children: 'Annotate selection', side: 'bottom' }}
      >
        Comment
      </Button>
    </BubbleMenu>
  )
}
