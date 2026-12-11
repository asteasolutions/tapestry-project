import { Link } from 'react-router'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Icon } from 'tapestry-core-client/src/components/lib/icon/index'
import EmptyBookmarks from '../../../../assets/images/onboarding/empty-bookmarks.svg'
import { dashboardPath } from '../../../../utils/paths'
import { OnboardingHero } from '../hero'
import { GalleryPreview } from '../gallery-preview'
import styles from './styles.module.css'

interface BookmarksEmptyStateProps {
  onTapestryModified: () => unknown
}

export function BookmarksGalleryPreview({ onTapestryModified }: BookmarksEmptyStateProps) {
  return (
    <GalleryPreview
      title="Explore the Gallery"
      subtitle="Bookmark your favorites from the Gallery to find them quickly and easily."
      onTapestryModified={onTapestryModified}
    />
  )
}

export function BookmarksEmptyState({ onTapestryModified }: BookmarksEmptyStateProps) {
  return (
    <div className={styles.root}>
      <OnboardingHero
        title="Bookmark а Tapestry"
        description={
          <>
            Bookmarking tapestries lets you come back to your favorites. Bookmark any tapestry from
            its About menu (indicated with a <Icon icon="info" size={16} className={styles.info} />)
            and it will be saved here, ready to explore again or duplicate.
          </>
        }
        actions={
          <Button component={Link} to={dashboardPath('public')} icon="public">
            Explore the Gallery
          </Button>
        }
        aside={<img src={EmptyBookmarks} alt="" draggable={false} className={styles.image} />}
      />
      <BookmarksGalleryPreview onTapestryModified={onTapestryModified} />
    </div>
  )
}
