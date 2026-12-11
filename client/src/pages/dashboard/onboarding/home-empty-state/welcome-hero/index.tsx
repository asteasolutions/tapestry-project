import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { TapestryDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry'
import { resource } from '../../../../../services/rest-resources'
import { tapestryPath } from '../../../../../utils/paths'
import { TapestryWithOwner } from '../../../../tapestry/view-model'
import { DEMO_VIDEO_URL } from '../../../../landing-page/media-section'
import { OnboardingHero } from '../../hero'
import styles from './styles.module.css'

// Every instance has its own copy of the How-to tapestry in its Gallery, owned by different users
const HOW_TO_TITLE = 'Tapestries How-to Videos'

interface WelcomeHeroProps {
  name?: string
  onNewTapestry: () => unknown
}

export function WelcomeHero({ name, onNewTapestry }: WelcomeHeroProps) {
  const { data: howTo } = useAsync(async ({ signal }) => {
    const { data } = await resource('tapestries').list(
      {
        filter: { 'featured:eq': 'true', 'title:eq': HOW_TO_TITLE },
        include: ['owner'],
        orderBy: 'createdAt',
        limit: 1,
      },
      { signal },
    )
    return data.at(0) as TapestryWithOwner<TapestryDto> | undefined
  }, [])

  return (
    <OnboardingHero
      eyebrow={name ? `Welcome, ${name}!` : 'Welcome!'}
      title="Get started with Tapestries"
      description="A tapestry is a canvas where you gather various media types (images, videos, PDF documents, web pages...), explore connections between them, and then share what you've made. Here are a few different ways to get started. Everything you make is private until you choose to share it."
      actions={
        <>
          <Button icon="add" onClick={() => onNewTapestry()}>
            Start with a blank canvas
          </Button>
          <Button
            component="a"
            variant="clear"
            href={DEMO_VIDEO_URL}
            target="_blank"
            className={styles.demo}
          >
            Watch a demo
          </Button>
        </>
      }
      aside={
        howTo && (
          <div className={styles.howTo}>
            {howTo.thumbnail && <img src={howTo.thumbnail} alt="" draggable={false} />}
            <Text variant="bodySm" className={styles.howToTitle}>
              {howTo.title}
            </Text>
            <Text variant="bodySm" className={styles.howToDescription}>
              This canvas will run you through the basics of making a tapestry.
            </Text>
            <Button
              component="a"
              variant="secondary"
              href={tapestryPath(howTo.owner.username, howTo.slug)}
              target="_blank"
            >
              Try it out
            </Button>
          </div>
        )
      }
    />
  )
}
