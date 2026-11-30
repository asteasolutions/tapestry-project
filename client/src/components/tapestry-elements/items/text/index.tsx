import { omit } from 'lodash-es'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import {
  createSelectionState,
  RichTextEditorApi,
  SelectionState,
} from 'tapestry-core-client/src/components/lib/rich-text-editor'
import { TextItemViewer } from 'tapestry-core-client/src/components/tapestry/items/text/viewer'
import { COLOR_PRESETS, TRANSPARENT } from 'tapestry-core-client/src/theme'
import { LiteralColor } from 'tapestry-core-client/src/theme/types'
import { TextItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { TapestryItemProps } from '..'
import { useDispatch, useTapestryData } from '../../../../pages/tapestry/tapestry-providers'
import { updateItem } from '../../../../pages/tapestry/view-model/store-commands/items'
import { userSettings } from '../../../../services/user-settings'
import { useTapestryPath } from '../../../../hooks/use-tapestry-path'
import { buildToolbarMenu } from '../../item-toolbar'
import { useItemToolbar } from '../../item-toolbar/use-item-toolbar'
import { TapestryItem } from '../tapestry-item'
import { ToggleFormatButton, tooltip } from './toggle-format-button'
import { richTextEditorToolbar } from './toolbar'
import { useTextboxLink } from '../../../../hooks/use-textbox-link'
import { isHtmlEmpty } from 'tapestry-core-client/src/lib/dom'
import styles from './styles.module.css'

const BACKGROUND_COLORS: Record<LiteralColor, string> = COLOR_PRESETS

function removeBlankLinesAtEnd(text: string) {
  return text.replace(/(?:<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>)+$/gi, '')
}
export const FOREGROUND_COLORS = omit(BACKGROUND_COLORS, TRANSPARENT)

export const TextItem = memo(({ id }: TapestryItemProps) => {
  const editorAPI = useRef<RichTextEditorApi>(undefined)
  const dto = useTapestryData(`items.${id}.dto`) as TextItemDto
  const {
    id: tapestryId,
    interactionMode,
    interactiveElement,
  } = useTapestryData(['id', 'interactionMode', 'interactiveElement'])
  const dispatch = useDispatch()
  const tapestryPath = useTapestryPath('view')

  const [selection, setSelection] = useState<SelectionState>()
  const [unsavedContent, setUnsavedContent] = useState<string | null>(null)

  const isEditMode = interactionMode === 'edit'
  const isInteractiveElement = id === interactiveElement?.modelId
  const isEditable = isEditMode && isInteractiveElement
  const isTransparent = !dto.backgroundColor || dto.backgroundColor === TRANSPARENT
  const isEmpty = useMemo(() => isHtmlEmpty(dto.text), [dto.text])
  const showEmptyOutline = isEditMode && !isInteractiveElement && isTransparent && isEmpty

  const {
    addLink,
    closeLinkModal,
    addingLink,
    ui: linkModalUi,
  } = useTextboxLink({
    editorAPI,
    tapestryId,
    tapestryPath,
    isEditable: isEditMode,
    onLinkApplied: () => editorAPI.current?.editor().chain().unsetColor().run(),
  })

  if (addingLink && !isEditable) {
    closeLinkModal()
  }

  useEffect(() => {
    if (isEditable) {
      return
    }
    setShowFormatToolbar(false)

    if (unsavedContent !== null) {
      dispatch(updateItem(id, { dto: { text: removeBlankLinesAtEnd(unsavedContent) } }))
      setUnsavedContent(null)
    }
  }, [isEditable, dispatch, id, unsavedContent])

  const [showFormatToolbar, setShowFormatToolbar] = useState(false)

  const formattingControls = richTextEditorToolbar({
    editorAPI,
    selection,
    tapestryId,
    onLinkClick: () => {
      if (addingLink) {
        closeLinkModal()
      } else {
        closeSubmenu()
        addLink()
      }
    },
    addingLink,
    itemBackgroundColor: dto.backgroundColor,
    onBackgroundColorChange: (color, shouldClose) => {
      dispatch(updateItem(id, { dto: { backgroundColor: color } }))
      userSettings.updateTapestrySettings(tapestryId, { textItemColor: color })
      if (shouldClose) {
        closeSubmenu()
        editorAPI.current?.focus()
      }
    },
    onColorChange: (color, shouldClose) => {
      userSettings.updateTapestrySettings(tapestryId, { fontColor: color })
      editorAPI.current?.fgColor(color)
      if (shouldClose) {
        closeSubmenu()
      }
    },
    onToggleMenu: (id) => {
      closeLinkModal()
      selectSubmenu(id, true)
    },
  })

  const controls = buildToolbarMenu({ dto, isEdit: isEditMode, omit: { title: true } })

  const { selectSubmenu, toolbar, closeSubmenu } = useItemToolbar(id, {
    items: isEditMode
      ? [
          {
            element: (
              <ToggleFormatButton
                formatting={showFormatToolbar}
                onClick={() => setShowFormatToolbar(!showFormatToolbar)}
              />
            ),
            tooltip: tooltip(showFormatToolbar),
          },
          'separator',
          ...(showFormatToolbar ? formattingControls : controls),
        ]
      : controls,
  })

  return (
    <TapestryItem id={id} halo={toolbar}>
      <TextItemViewer
        id={id}
        api={editorAPI}
        className={showEmptyOutline ? styles.emptyOutline : undefined}
        // setting value to unsavedContent prevents re-rendering of the editor with old text before the model updates
        value={!isEditable && unsavedContent !== null ? unsavedContent : dto.text}
        placeholder={isEditable ? 'Add your text here...' : undefined}
        isEditable={isEditable}
        preventInternalLinkHandling={isEditMode}
        events={{
          onChange: (value) => {
            setUnsavedContent(value)
          },
          onCreate: (editor) => {
            if (isEditable) {
              if (editorAPI.current?.text().trim()) {
                editor
                  .chain()
                  .setTextSelection({ from: editor.$doc.from, to: editor.$doc.to })
                  .run()
              } else {
                const { fontColor, fontSize } = userSettings.getTapestrySettings(tapestryId)
                // The editor commands are always focusing the editor
                editor.chain().setColor(fontColor).setFontSize(fontSize).run()
              }
              setSelection(createSelectionState(editor))
            }
          },
          onSelectionChanged: (state) => {
            setSelection(state)
            closeLinkModal()
          },
          onClick: (e) => {
            const anchor = (e.target as HTMLElement).closest('a')
            if (!e.isDefaultPrevented() && anchor) {
              editorAPI.current?.editor().chain().extendMarkRange('link').run()
              // onSelectionChanged should be synchronous and called before addLink
              addLink()
            }
          },
          onCreateLink: () => {
            addLink()
            return true
          },
          onKeyDown: (e) => {
            if (e.code === 'Escape') {
              editorAPI.current?.editor().chain().blur().run()
            }
          },
        }}
      />
      {linkModalUi}
    </TapestryItem>
  )
})
