import { useTapestryData } from '../../pages/tapestry/tapestry-providers'
import { Icon, IconName } from 'tapestry-core-client/src/components/lib/icon/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { Shortcut } from 'tapestry-core-client/src/components/tapestry/help-pane/shortcuts-pane'
import { shortcutLabel } from 'tapestry-core-client/src/lib/keyboard-event'
import { metaKey } from 'tapestry-core-client/src/lib/user-agent'
import styles from './styles.module.css'

interface Tip {
  icon: IconName
  text: string
  shortcut?: string
}

const ADD_ITEM_TIPS: Tip[] = [
  { icon: 'upload_file', text: 'Upload a file', shortcut: 'I' },
  { icon: 'add_link', text: 'Paste a link', shortcut: 'meta + V' },
  { icon: 'text_fields', text: 'Write text', shortcut: 'T' },
]

const NAVIGATION_TIPS: Tip[] = [
  { icon: 'zoom_in', text: `${metaKey} + mouse scroll to zoom` },
  { icon: 'open_with', text: 'Space + drag to pan' },
  { icon: 'pan_tool', text: 'Drag items to move them' },
]

export function QuickTips() {
  const { items, interactionMode } = useTapestryData(['items', 'interactionMode'])
  if (Object.keys(items).length !== 0 || interactionMode === 'view') {
    return null
  }

  return (
    <div className={styles.root}>
      <div className={styles.card}>
        <Text component="div" variant="h6">
          Add your first item
        </Text>
        <Text component="div" variant="bodySm" className={styles.subtitle}>
          Drop a file anywhere on the canvas, or start here:
        </Text>
        <div className={styles.addItemTips}>
          {ADD_ITEM_TIPS.map((tip) => (
            <div className={styles.tip} key={tip.text}>
              <Icon icon={tip.icon} />
              <Text variant="bodySm" className={styles.tipText}>
                {tip.text}
              </Text>
              {tip.shortcut && <Shortcut keys={shortcutLabel(tip.shortcut).split(' + ')} />}
            </div>
          ))}
        </div>

        <hr />

        <Text component="div" variant="bodySm" className={styles.sectionTitle}>
          Navigation tips
        </Text>
        <div className={styles.navigationTips}>
          {NAVIGATION_TIPS.map((tip) => (
            <div className={styles.tip} key={tip.text}>
              <Icon icon={tip.icon} />
              <Text variant="bodySm">{tip.text}</Text>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
