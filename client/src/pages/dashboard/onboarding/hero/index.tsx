import { ReactNode } from 'react'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import styles from './styles.module.css'

interface OnboardingHeroProps {
  eyebrow?: ReactNode
  title: ReactNode
  description: ReactNode
  actions?: ReactNode
  aside?: ReactNode
}

export function OnboardingHero({
  eyebrow,
  title,
  description,
  actions,
  aside,
}: OnboardingHeroProps) {
  return (
    <section className={styles.root}>
      <div className={styles.content}>
        {eyebrow && <Text className={styles.eyebrow}>{eyebrow}</Text>}
        <Text component="h2" variant="h5" className={styles.title}>
          {title}
        </Text>
        <Text component="p" className={styles.description}>
          {description}
        </Text>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {aside && <div className={styles.aside}>{aside}</div>}
    </section>
  )
}
