import { times } from 'lodash-es'
import { LazyList } from '../../../components/lazy-list'
import { SkeletonLoader } from '../skeleton-loader'
import { TapestryCard } from '../tapestry-card'
import { ReactNode, useCallback, useEffect, useState } from 'react'
import {
  LazyListLoader,
  LazyListRequestItems,
} from '../../../components/lazy-list/lazy-list-loader'
import { resource } from '../../../services/rest-resources'
import styles from './styles.module.css'
import { TapestryDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry'
import { ListParamsInputDto } from 'tapestry-shared/src/data-transfer/resources/dtos/common'
import { useSession } from '../../../layouts/session'
import { NoTapestriesPlaceholder } from './no-tapestries-placeholder'
import { TapestryWithOwner } from '../../tapestry/view-model'
import { Breakpoint, breakpointForWidth } from '../../../providers/responsive-provider'

export interface TapestryListItem extends TapestryWithOwner<TapestryDto> {
  isBookmarked: boolean
}

const BANNER_ITEM = { id: 'banner', isBanner: true } as const

export type TapestryListEntry = TapestryListItem | typeof BANNER_ITEM

export function toTapestryListItem(tapestry: TapestryDto, isBookmarked = !!tapestry.isBookmarked) {
  return { ...(tapestry as TapestryWithOwner<TapestryDto>), isBookmarked }
}

// For simplicity this includes the gaps
const XL_MIN_COLUMN_WIDTH = 380

export function useTapestryListColumnCount() {
  const determineColumnCount = () => {
    switch (breakpointForWidth(window.innerWidth)) {
      case Breakpoint.XL:
        return Math.trunc(window.innerWidth / XL_MIN_COLUMN_WIDTH)
      case Breakpoint.LG:
        return 3
      case Breakpoint.MD:
        return 2
      case Breakpoint.SM:
      case Breakpoint.XS:
        return 1
    }
  }

  const [columnCount, setColumnCount] = useState(determineColumnCount())

  useEffect(() => {
    const onWindowResize = () => setColumnCount(determineColumnCount())
    window.addEventListener('resize', onWindowResize)
    return () => window.removeEventListener('resize', onWindowResize)
  }, [])

  return columnCount
}

interface TapestryListProps {
  filter: ListParamsInputDto['filter']
  orderBy: ListParamsInputDto['orderBy']
  onLoaderInitialized?: (loader: LazyListLoader<TapestryListEntry>) => void
  header?: ReactNode
  banner?: ReactNode
  galleryPreview?: ReactNode
  emptyPlaceholder?: ReactNode
  onNewTapestry: () => unknown
  showNewTapestryButton: boolean
}

export function TapestryList({
  filter,
  orderBy,
  onLoaderInitialized,
  onNewTapestry,
  showNewTapestryButton,
  header,
  galleryPreview,
  banner,
  emptyPlaceholder,
}: TapestryListProps) {
  const [tapestryLoader, setTapestryLoader] = useState<LazyListLoader<TapestryListEntry> | null>(
    null,
  )
  const userId = useSession().user?.id
  const allBookmarked = !!userId && filter?.['bookmarkedBy:eq'] === userId

  const hasBanner = !!banner

  const loadTapestries = useCallback<LazyListRequestItems<TapestryListEntry>>(
    async (skip, limit, signal) => {
      // The banner is the item at index 0, so the tapestries are shifted by one
      const isStart = skip === 0
      const tapestries = await resource('tapestries').list(
        {
          filter,
          orderBy,
          include: ['owner', 'userAccess', ...(allBookmarked ? [] : (['isBookmarked'] as const))],
          skip: hasBanner && !isStart ? skip - 1 : skip,
          limit: hasBanner && isStart ? limit - 1 : limit,
        },
        { signal },
      )

      const items = tapestries.data.map((t) =>
        toTapestryListItem(t, allBookmarked || !!t.isBookmarked),
      )

      if (!hasBanner || tapestries.total === 0) {
        return { ...tapestries, data: items }
      }

      return {
        data: isStart ? [BANNER_ITEM, ...items] : items,
        total: tapestries.total + 1,
        skip: tapestries.skip + (isStart ? 0 : 1),
      }
    },
    [filter, orderBy, allBookmarked, hasBanner],
  )

  const columnCount = useTapestryListColumnCount()

  return (
    <LazyList
      header={header}
      footer={galleryPreview}
      className={styles.root}
      style={{ '--column-count': columnCount } as React.CSSProperties}
      loadingEdgeProximity={10}
      requestItems={loadTapestries}
      segmentLength={columnCount > 1 ? columnCount : undefined}
      onLoaderInitialized={(loader) => {
        setTapestryLoader(loader)
        onLoaderInitialized?.(loader)
      }}
      renderItem={(item, index) =>
        'isBanner' in item ? (
          banner
        ) : (
          <TapestryCard
            tapestry={item}
            eagerThumbnail={index < columnCount}
            key={item.id}
            onTapestryDeleted={() => tapestryLoader?.reload()}
            onTapestryModified={() => tapestryLoader?.reload()}
          />
        )
      }
      emptyPlaceholder={
        emptyPlaceholder ?? (
          <NoTapestriesPlaceholder
            showNewTapestryButton={showNewTapestryButton}
            onNewTapestry={onNewTapestry}
          />
        )
      }
      loadingIndicator={
        <>
          {times(8, (id) => (
            <SkeletonLoader key={id} />
          ))}
        </>
      }
    />
  )
}
