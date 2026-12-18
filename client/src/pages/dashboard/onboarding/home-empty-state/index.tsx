import { ReactNode } from 'react'
import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { useSession } from '../../../../layouts/session'
import { resource } from '../../../../services/rest-resources'
import { GalleryPreview } from '../gallery-preview'
import { WelcomeHero } from './welcome-hero'
import { ReturningHero } from './returning-hero'
import styles from './styles.module.css'

interface HomeGalleryPreviewProps {
  banner?: ReactNode
  onTapestryModified: () => unknown
}

export function HomeGalleryPreview({ banner, onTapestryModified }: HomeGalleryPreviewProps) {
  return (
    <GalleryPreview
      title="Inspiration from the Gallery"
      subtitle="Open one to explore it, or visit the Gallery for more inspiration."
      banner={banner}
      onTapestryModified={onTapestryModified}
    />
  )
}

interface HomeEmptyStateProps {
  banner?: ReactNode
  onNewTapestry: () => unknown
  onTapestryModified: () => unknown
}

export function HomeEmptyState({ banner, onNewTapestry, onTapestryModified }: HomeEmptyStateProps) {
  const { user } = useSession()
  const name = user?.givenName || user?.username
  const userId = user?.id

  const { data: hasDeletedTapestries, loading } = useAsync(
    async ({ signal }) =>
      !!userId &&
      !!(await resource('users').read({ id: userId }, {}, { signal })).hasDeletedTapestries,
    [userId],
  )

  if (loading) {
    return null
  }

  return (
    <div className={styles.root}>
      {hasDeletedTapestries ? (
        <ReturningHero name={name} onNewTapestry={onNewTapestry} />
      ) : (
        <WelcomeHero name={name} onNewTapestry={onNewTapestry} />
      )}
      <HomeGalleryPreview banner={banner} onTapestryModified={onTapestryModified} />
    </div>
  )
}
