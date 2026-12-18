import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import styles from './styles.module.css'

const USE_CASES = [
  { title: 'Just exploring', description: 'Looking around to see what Tapestries can do' },
  {
    title: 'Teaching or learning',
    description: 'Assignments, class projects, research with students',
  },
  {
    title: 'A collection or archive',
    description: 'Sharing a library, museum or community archive',
  },
  {
    title: 'Personal research or creative work',
    description: 'Mapping ideas, sources and inspiration for a project',
  },
]

interface UseCaseStepProps {
  value?: string
  onChange: (useCase: string) => void
}

export function UseCaseStep({ value, onChange }: UseCaseStepProps) {
  return (
    <div className={styles.root}>
      <div>
        <Text component="div" className={styles.label}>
          What would you like to do with Tapestries?
        </Text>
        <Text component="div" variant="bodyXs" className={styles.secondaryText}>
          Optional. It helps us suggest a good first step, and answers are only used in aggregate.
        </Text>
      </div>
      {USE_CASES.map(({ title, description }) => (
        <label key={title} className={styles.option}>
          <input
            type="radio"
            name="use-case"
            checked={value === title}
            onChange={() => onChange(title)}
          />
          <span>
            <Text component="div" variant="bodySm" className={styles.label}>
              {title}
            </Text>
            <Text component="div" variant="bodyXs" className={styles.secondaryText}>
              {description}
            </Text>
          </span>
        </label>
      ))}
    </div>
  )
}
