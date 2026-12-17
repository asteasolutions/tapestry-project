import { ReactNode, useEffect, useRef, useState } from 'react'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import Gemini from '../../assets/icons/gemini.svg?react'
import { SvgIcon } from 'tapestry-core-client/src/components/lib/svg-icon/index'
import { AIChat } from '../ai-chat'
import { isItemCommentsPaneType } from '../item-comments-panel'
import { HelpPane } from 'tapestry-core-client/src/components/tapestry/help-pane'
import {
  useDispatch,
  useTapestryData,
  useTapestryStore,
} from '../../pages/tapestry/tapestry-providers'
import {
  hideEditControls,
  setSidePane,
  setSnackbar,
} from '../../pages/tapestry/view-model/store-commands/tapestry'
import { SidePane as BaseSidePane } from 'tapestry-core-client/src/components/tapestry/side-pane/index.js'
import { SearchPane } from 'tapestry-core-client/src/components/tapestry/search/search-pane/index.js'
import {
  DEFAULT_GUIDE,
  GuideSection,
} from 'tapestry-core-client/src/components/tapestry/help-pane/guide-pane'
import { thru } from 'lodash-es'
import {
  Action,
  ActionsSection,
  CustomKeys,
  DEFAULT_ACTIONS,
} from 'tapestry-core-client/src/components/tapestry/help-pane/shortcuts-pane'
import { deepFreeze } from 'tapestry-core/src/utils'
import { EditorSidePaneType, TapestrySearchParams } from '../../pages/tapestry/view-model'
import { DiscussionPane } from '../discussion-pane'
import { RelCommentsPane } from '../rel-comments-pane'
import { FirstStepsPane } from '../first-steps-pane'
import { userSettings } from '../../services/user-settings'
import clsx from 'clsx'
import styles from './styles.module.css'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { usePropRef } from 'tapestry-core-client/src/components/lib/hooks/use-prop-ref'
import { omit } from 'lodash-es'

const EDITOR_GUIDE: GuideSection[] = [
  {
    title: 'Add text and files',
    tips: [
      { icon: 'image', text: 'Drag and drop media and files from your computer' },
      { icon: 'file_copy', text: 'Paste links and files on the canvas' },
      { icon: 'view_sidebar', text: 'Click to add files or text from the sidebar' },
    ],
  },
  ...thru(structuredClone(DEFAULT_GUIDE), (defaultGuide) => {
    const nav = defaultGuide.find((s) => s.title === 'Navigate')
    nav?.tipGroups?.[0].tips.push({ icon: 'pan_tool', text: 'Click and drag to move objects' })
    return defaultGuide
  }),
]

const commonActions: Record<string, Action[]> = {
  'General shortcuts': [{ name: 'Switch between modes', shortcut: 'E' }],
}

const VIEWER_ACTIONS = deepFreeze(
  thru(structuredClone(DEFAULT_ACTIONS), (actions) => {
    const general = actions.find((s) => s.title === 'General shortcuts')
    general?.actions.push(...commonActions[general.title])

    const navigation = actions.find((s) => s.title === 'Navigation')
    navigation?.actions.push({ name: 'Navigate presentation', shortcut: CustomKeys.Presentation })
    return actions
  }),
)

const EDITOR_ACTIONS: ActionsSection[] = thru(structuredClone(DEFAULT_ACTIONS), (actions) => {
  const general = actions.find((s) => s.title === 'General shortcuts')
  general?.actions.push(
    ...commonActions[general.title],
    { name: 'Undo', shortcut: 'meta + Z' },
    { name: 'Redo', shortcut: 'meta + shift + Z | meta + Y' },
    { name: 'Add text', shortcut: 'T' },
    { name: 'Import files', shortcut: 'I' },
    { name: 'Import from link', shortcut: 'meta + K' },
    { name: 'Record audio or video', shortcut: 'R' },
    { name: 'Set viewport', shortcut: 'meta + shift + S' },
  )

  const items = actions.find((s) => s.title === 'Item shortcuts')
  items?.actions.push(
    { name: 'Delete item(s)', shortcut: 'Delete | Backspace' },
    { name: 'Move item(s)', shortcut: CustomKeys.Arrows },
    { name: 'Make a copy of item(s)', shortcut: 'meta + D' },
    { name: 'Change thumbnail', shortcut: 'meta + alt + T' },
    { name: 'Copy item(s)', shortcut: 'meta + C' },
    { name: 'Paste item(s)', shortcut: 'meta + V' },
    { name: 'Drag item(s) precisely', shortcut: CustomKeys.Meta },
    { name: 'Resize item(s) precisely', shortcut: CustomKeys.Meta },
    { name: 'Resize item(s) proportionally', shortcut: 'Shift' },
    { name: 'Copy size', shortcut: 'meta + alt + C' },
    { name: 'Paste size', shortcut: 'meta + alt + V' },
    { name: "Show item's info", shortcut: 'meta + I' },
  )

  actions.push({
    title: 'Text editor',
    actions: [
      { name: 'Toggle formatting', shortcut: 'alt + F' },
      { name: 'Bold', shortcut: 'meta + B' },
      { name: 'Italic', shortcut: 'meta + I' },
      { name: 'Underline', shortcut: 'meta + U' },
      { name: 'Strikethrough', shortcut: 'meta + shift + S' },
      { name: 'Align right', shortcut: 'meta + shift + R' },
      { name: 'Align left', shortcut: 'meta + shift + L' },
      { name: 'Align center', shortcut: 'meta + shift + E' },
      { name: 'Align justified', shortcut: 'meta + shift + J' },
      { name: 'Bullet list', shortcut: 'meta + shift + 8' },
      { name: 'Numbered list', shortcut: 'meta + shift + 7' },
    ],
  })

  return actions
})

const headerText: Partial<Record<EditorSidePaneType, ReactNode>> = {
  discussion: 'Discussion',
  'rel-comments': 'Comments',
  shortcuts: 'Help',
  guide: 'Help',
  'first-steps': 'First steps',
  'ai-chat': (
    <div style={{ display: 'flex', gap: '5px' }}>
      <SvgIcon Icon={Gemini} size={24} />
      <Text>Gemini</Text>
    </div>
  ),
}

interface SidePaneProps {
  isHelpMenuOpen?: boolean
}

export function SidePane({ isHelpMenuOpen }: SidePaneProps) {
  const {
    id: tapestryId,
    displaySidePane,
    interactionMode,
    interactiveElement,
  } = useTapestryData(['id', 'displaySidePane', 'interactionMode', 'interactiveElement'])
  const [isMinimized, setIsMinimized] = useState(false)
  const dispatch = useDispatch()
  const store = useTapestryStore()

  const type = displaySidePane?.type

  const isEditMode = interactionMode === 'edit'
  useEffect(() => {
    if (
      isEditMode &&
      !userSettings.currentSettings.firstStepsDismissed &&
      !store.get('displaySidePane')
    ) {
      dispatch(setSidePane(EditorSidePaneType.FirstSteps))
    }
  }, [tapestryId, isEditMode, store, dispatch])

  const isFirstSteps = type === EditorSidePaneType.FirstSteps
  const [isFadingOut, setIsFadingOut] = useState(false)
  useEffect(() => setIsFadingOut(false), [type])
  const dismissFirstSteps = () => {
    userSettings.update({ firstStepsDismissed: true })
    setIsFadingOut(true)
  }

  // The rel comments pane shows the comments of the selected rel, so close it when no rel is
  // selected. Item comments are synced with the selection by `ItemCommentsPanel`.
  const isRelSelected = interactiveElement?.modelType === 'rel'
  useEffect(() => {
    if (type === EditorSidePaneType.RelComments && !isRelSelected) {
      dispatch(setSidePane(null))
    }
  }, [type, isRelSelected, dispatch])

  const navigation = useNavigationState<TapestrySearchParams>()
  const navigationRef = usePropRef(navigation)
  const { commentId, focus } = navigation.params
  const isDiscussionLinked = !!commentId && !focus
  const isLinkedPaneOpen = isDiscussionLinked && type === EditorSidePaneType.Discussion
  const wasLinkedPaneOpenRef = useRef(isLinkedPaneOpen)

  useEffect(() => {
    const wasLinkedPaneOpen = wasLinkedPaneOpenRef.current
    wasLinkedPaneOpenRef.current = isLinkedPaneOpen

    if (!isDiscussionLinked) {
      return
    }

    if (wasLinkedPaneOpen && !isLinkedPaneOpen) {
      const { params, locationState, setNavigationState } = navigationRef.current
      void setNavigationState(omit(params, 'commentId'), { state: locationState })
    } else if (!wasLinkedPaneOpen && !isLinkedPaneOpen) {
      dispatch(setSidePane(EditorSidePaneType.Discussion))
    }
  }, [isDiscussionLinked, isLinkedPaneOpen, navigationRef, dispatch])

  // Item comments are displayed in a panel docked next to the item (see `ItemCommentsPanel`)
  const isDockedToItem = isItemCommentsPaneType(type)

  const content =
    type === EditorSidePaneType.RelComments ? (
      <RelCommentsPane />
    ) : type === EditorSidePaneType.Discussion ? (
      <DiscussionPane />
    ) : type === EditorSidePaneType.AIChat ? (
      <AIChat
        tapestryId={tapestryId}
        canAttachItems
        onPickingItems={(isPicking, count) => {
          setIsMinimized(isPicking)
          dispatch(
            isPicking && setSnackbar('Select the items to attach and click Done'),
            count !== undefined && setSnackbar(`${count} item(s) have been attached`),
            hideEditControls(isPicking),
          )
        }}
      />
    ) : type === EditorSidePaneType.Guide || type === EditorSidePaneType.Shortcuts ? (
      <HelpPane
        sidePaneType={type}
        guide={isEditMode ? EDITOR_GUIDE : DEFAULT_GUIDE}
        shortcuts={isEditMode ? EDITOR_ACTIONS : VIEWER_ACTIONS}
      />
    ) : type === EditorSidePaneType.FirstSteps ? (
      <FirstStepsPane onDismiss={dismissFirstSteps} />
    ) : type === EditorSidePaneType.Search ? (
      <SearchPane />
    ) : undefined

  return (
    <BaseSidePane
      heading={type && headerText[type]}
      isMinimized={isMinimized}
      isShown={!!displaySidePane && !isDockedToItem}
      className={clsx({
        [styles.firstSteps]: isFirstSteps,
        [styles.fadedOut]: isFirstSteps && (isFadingOut || isHelpMenuOpen),
      })}
      onClose={isFirstSteps ? dismissFirstSteps : undefined}
      onTransitionEnd={(event) => {
        if (isFadingOut && event.propertyName === 'opacity') {
          dispatch(setSidePane(null))
        }
      }}
    >
      {content}
    </BaseSidePane>
  )
}
