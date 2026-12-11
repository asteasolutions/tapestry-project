import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Icon, IconName } from 'tapestry-core-client/src/components/lib/icon/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import EmptyShared from '../../../../assets/images/onboarding/empty-shared.svg'
import { OnboardingHero } from '../hero'
import styles from './styles.module.css'

const SHARING_USES: { icon: IconName; title: string; description: string }[] = [
  {
    icon: 'group',
    title: 'Build together',
    description:
      'Invite a few people you trust to pull their sources, clips and notes into one tapestry.',
  },
  {
    icon: 'menu_book',
    title: 'Learn together',
    description:
      'Give a class or study group one shared canvas where everyone collects their findings.',
  },
  {
    icon: 'globe_book',
    title: 'Steward knowledge',
    description: 'Keep and share your knowledge and archives in a space that is built to last.',
  },
]

interface SharedEmptyStateProps {
  onNewTapestry: () => unknown
}

export function SharedEmptyState({ onNewTapestry }: SharedEmptyStateProps) {
  return (
    <div className={styles.root}>
      <OnboardingHero
        title="You'll find Tapestries shared with you here"
        description="When someone invites you to one of their tapestries, it will appear here. Tapestries are private by default, so you'll only see the ones their owners choose to share with you."
        aside={<img src={EmptyShared} alt="" draggable={false} className={styles.image} />}
      />
      <section className={styles.weave}>
        <div className={styles.intro}>
          <Text className={styles.eyebrow}>Weave with others</Text>
          <Text component="h2" variant="h5" className={styles.title}>
            Tapestries are meant to be shared
          </Text>
          <Text component="p" className={styles.description}>
            Start a tapestry and invite the people you want to think with. Share it by link or
            invite them directly, and choose whether they can view it or add to it.
          </Text>
          <Button icon="group" onClick={() => onNewTapestry()} className={styles.start}>
            Start a tapestry together
          </Button>
          <Text variant="bodyXs" className={styles.description}>
            You can invite collaborators as soon as it&apos;s created.
          </Text>
        </div>
        {SHARING_USES.map(({ icon, title, description }) => (
          <div key={title} className={styles.card}>
            <Icon icon={icon} size={32} className={styles.icon} />
            <Text component="h3" variant="h6" className={styles.title}>
              {title}
            </Text>
            <Text variant="bodySm" className={styles.description}>
              {description}
            </Text>
          </div>
        ))}
      </section>
    </div>
  )
}
