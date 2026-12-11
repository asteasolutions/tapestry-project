import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import EmptyTapestries from '../../../../../assets/images/onboarding/empty-tapestries.svg'
import { OnboardingHero } from '../../hero'
import styles from './styles.module.css'

interface ReturningHeroProps {
  name?: string
  onNewTapestry: () => unknown
}

export function ReturningHero({ name, onNewTapestry }: ReturningHeroProps) {
  return (
    <OnboardingHero
      eyebrow={name ? `Welcome back, ${name}!` : 'Welcome back!'}
      title="Your tapestries will live here"
      description="Start on a blank canvas, or copy an example to see how others weave media together. Everything you make is private until you choose to share it."
      actions={
        <Button icon="add" onClick={() => onNewTapestry()}>
          Start a new tapestry
        </Button>
      }
      aside={<img src={EmptyTapestries} alt="" draggable={false} className={styles.image} />}
    />
  )
}
