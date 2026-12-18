import { ReactNode } from 'react'
import { noop } from 'lodash-es'
import { Link } from 'react-router'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { resource } from '../../../../services/rest-resources'
import { useSession } from '../../../../layouts/session'
import { dashboardPath } from '../../../../utils/paths'
import { TapestryCard } from '../../tapestry-card'
import { toTapestryListItem, useTapestryListColumnCount } from '../../tapestry-list'
import styles from './styles.module.css'

const CARD_COUNT = 4

interface GalleryPreviewProps {
  title: string
  subtitle: string
  banner?: ReactNode
  onTapestryModified?: () => unknown
}

export function GalleryPreview({
  title,
  subtitle,
  banner,
  onTapestryModified,
}: GalleryPreviewProps) {
  const userId = useSession().user?.id
  const columnCount = useTapestryListColumnCount()
  const cardCount = columnCount > 1 ? columnCount : CARD_COUNT
  const limit = banner ? cardCount - 1 : cardCount

  const { data: tapestries, reload } = useAsync(
    async ({ signal }) =>
      (
        await resource('tapestries').list(
          {
            filter: {
              'featured:eq': 'true',
              ...(userId ? { 'suggestedFor:eq': userId } : {}),
            },
            orderBy: 'galleryPosition',
            include: ['owner', 'userAccess', 'isBookmarked'],
            limit,
          },
          { signal },
        )
      ).data,
    [userId, limit],
  )

  const onModified = () => {
    reload(noop)
    onTapestryModified?.()
  }

  if (!tapestries?.length) {
    return null
  }

  return (
    <section className={styles.root}>
      <div className={styles.header}>
        <div>
          <Text component="h2" variant="h6" className={styles.title}>
            {title}
          </Text>
          <Text variant="bodySm" className={styles.subtitle}>
            {subtitle}
          </Text>
        </div>
        <Button
          component={Link}
          to={dashboardPath('public')}
          variant="clear"
          icon="chevron_right"
          className={styles.viewAll}
        >
          View all in the Gallery
        </Button>
      </div>
      <div
        className={styles.cards}
        style={{ '--column-count': columnCount } as React.CSSProperties}
      >
        {tapestries.map((tapestry) => (
          <TapestryCard
            key={tapestry.id}
            tapestry={toTapestryListItem(tapestry)}
            eagerThumbnail
            onTapestryModified={onModified}
          />
        ))}
        {banner}
      </div>
    </section>
  )
}
