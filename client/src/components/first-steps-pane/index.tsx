import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Icon, IconName } from 'tapestry-core-client/src/components/lib/icon/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { useDispatch } from '../../pages/tapestry/tapestry-providers'
import { setSidePane } from '../../pages/tapestry/view-model/store-commands/tapestry'
import styles from './styles.module.css'

interface Step {
  icon: IconName
  title: string
  description: string
}

const STEPS: Step[] = [
  {
    icon: 'upload_file',
    title: 'Add your first item',
    description: 'Drop a file from your computer, paste a link, or press I to upload.',
  },
  {
    icon: 'edit_square',
    title: 'Write a note',
    description: 'Press T and click where the text should go.',
  },
  {
    icon: 'polyline',
    title: 'Connect two items',
    description: "Link related items by dragging an arrow from an item's border to connect it.",
  },
  {
    icon: 'chat_bubble',
    title: 'Comment on an item',
    description: 'Add notes and context to an image, video or document.',
  },
  {
    icon: 'smart_display',
    title: 'Present your tapestry',
    description: 'Walk viewers through your items in order with our presentation feature.',
  },
]

export function FirstStepsPane() {
  const dispatch = useDispatch()

  return (
    <div className={styles.root}>
      <div className={styles.content}>
        <Text component="div" variant="bodySm" className={styles.subtitle}>
          A tapestry is a canvas of connected media you can annotate and present
        </Text>
        {STEPS.map((step) => (
          <div className={styles.step} key={step.title}>
            <div className={styles.stepIcon}>
              <Icon icon={step.icon} />
            </div>
            <div>
              <Text component="div" variant="bodySm" className={styles.stepTitle}>
                {step.title}
              </Text>
              <Text component="div" variant="bodySm" className={styles.stepDescription}>
                {step.description}
              </Text>
            </div>
          </div>
        ))}
      </div>
      <div className={styles.footer}>
        <Button variant="tertiary" onClick={() => dispatch(setSidePane(null))}>
          Got it
        </Button>
      </div>
    </div>
  )
}
