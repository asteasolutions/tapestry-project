import clsx from 'clsx'
import { RefObject, useEffect, useRef, useState } from 'react'
import { Icon } from 'tapestry-core-client/src/components/lib/icon/index'
import { matchHighlight, MatchRanges } from 'tapestry-core-client/src/lib/dom'
import { TRANSPARENT } from 'tapestry-core-client/src/theme'
import { Id } from 'tapestry-core/src/data-format/schemas/common'
import { TextItem } from 'tapestry-core/src/data-format/schemas/item'
import { useTapestryConfig } from '../..'
import {
  RichTextEditor,
  RichTextEditorApi,
  RichTextEditorProps,
} from '../../../lib/rich-text-editor'
import styles from './styles.module.css'
import { PreventInternalLinkHandlingContext, textLinkMarkView } from './text-link'

const SCROLL_TOLERANCE_PX = 20
const SCROLL_INDICATOR_MIN_SIZE = 24
const SCROLL_INDICATOR_RATIO = 0.03

function useHasScroll(editorRef: RefObject<RichTextEditorApi | undefined>) {
  const [hasScroll, setHasScroll] = useState(false)
  function compute() {
    const editor = editorRef.current
    if (!editor) {
      return false
    }
    const { scrollHeight, clientHeight } = editor.editor().view.dom
    return scrollHeight - clientHeight > SCROLL_TOLERANCE_PX
  }

  function check() {
    void document.fonts.ready.then(() => setHasScroll(compute()))
  }

  return { hasScroll, check }
}

export interface TextItemViewerProps extends Partial<RichTextEditorProps> {
  id: Id
  preventInternalLinkHandling?: boolean
}

function getScrollIndicatorSize(itemHeight: number, itemWidth: number) {
  return Math.max(
    SCROLL_INDICATOR_MIN_SIZE,
    SCROLL_INDICATOR_RATIO * Math.max(itemHeight, itemWidth),
  )
}

export function TextItemViewer({
  id,
  events,
  style,
  className,
  preventInternalLinkHandling,
  apiRef,
  ...rteProps
}: TextItemViewerProps) {
  const ownEditorAPIRef = useRef<RichTextEditorApi>(undefined)
  const editorAPI = apiRef ?? ownEditorAPIRef

  const { useStoreData } = useTapestryConfig()
  const dto = useStoreData(`items.${id}.dto`) as TextItem
  const { interactiveElement, searchTerm } = useStoreData(['interactiveElement', 'searchTerm'])

  const [currentSearchTerm, setCurrentSearchTerm] = useState<string | null>()
  const matchRanges = useRef<MatchRanges>(undefined)

  const isInteractiveElement = id === interactiveElement?.modelId

  const backgroundColor = dto.backgroundColor ?? TRANSPARENT

  const [wasInteractiveElement, setWasInteractiveElement] = useState(isInteractiveElement)

  if (searchTerm !== currentSearchTerm) {
    setCurrentSearchTerm(searchTerm)
    matchRanges.current?.removeFromHighlight(matchHighlight)
    if (searchTerm) {
      const editor = editorAPI.current?.editor().view.dom
      if (editor) {
        matchRanges.current = new MatchRanges(editor, searchTerm)
        matchRanges.current.addToHighlight(matchHighlight)
        if (isInteractiveElement) {
          matchRanges.current.scrollFirstRangeIntoView()
        }
      }
    } else {
      matchRanges.current = undefined
    }
  }

  useEffect(() => {
    if (wasInteractiveElement !== isInteractiveElement) {
      setWasInteractiveElement(isInteractiveElement)
      if (isInteractiveElement) {
        matchRanges.current?.scrollFirstRangeIntoView()
      } else {
        editorAPI.current?.editor().commands.setTextSelection(0)
      }
    }
  }, [isInteractiveElement, wasInteractiveElement, editorAPI])

  const { hasScroll, check } = useHasScroll(editorAPI)
  const indicatorSize = getScrollIndicatorSize(dto.size.height, dto.size.width)

  return (
    <PreventInternalLinkHandlingContext value={!!preventInternalLinkHandling}>
      <RichTextEditor
        apiRef={editorAPI}
        linkMarkView={textLinkMarkView}
        // setting value to unsavedContent prevents re-rendering of the editor with old text before the model updates
        value={dto.text}
        isEditable={false}
        style={{ backgroundColor, ...style }}
        className={clsx(styles.editor, className, {
          [styles.interactive]: isInteractiveElement,
        })}
        events={{
          onChange: (value) => {
            matchRanges.current?.removeFromHighlight(matchHighlight)
            events?.onChange?.(value)
          },
          onCreate: (editor) => {
            // In some cases when activating a text item the editor gets rerendered,
            // so we rerender the component with searchTerm null in order to reconstruct the match ranges.
            if (searchTerm) {
              setCurrentSearchTerm(null)
            }
            events?.onCreate?.(editor)
            check()
          },
          onSelectionChanged: events?.onSelectionChanged,
          onClick: events?.onClick,
          onCreateLink: events?.onCreateLink,
          onKeyDown: events?.onKeyDown,
          onBlur: events?.onBlur,
        }}
        {...rteProps}
      />
      {!isInteractiveElement && hasScroll && (
        <Icon
          icon="unfold_more"
          className={styles.scrollIndicator}
          style={
            {
              '--scroll-indicator-size': `${indicatorSize}px`,
            } as React.CSSProperties
          }
        />
      )}
    </PreventInternalLinkHandlingContext>
  )
}
