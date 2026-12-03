import clsx from 'clsx'
import { compact } from 'lodash-es'
import { CSSProperties, ReactNode, RefObject, useMemo, useState } from 'react'
import { intlFormat } from 'date-fns'
import { Icon, IconName } from 'tapestry-core-client/src/components/lib/icon/index'
import { Checkbox } from 'tapestry-core-client/src/components/lib/checkbox'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { TypographyName } from 'tapestry-core-client/src/theme/types'
import { useObservable } from 'tapestry-core-client/src/components/lib/hooks/use-observable'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { ItemCreateDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { LazyList, LazyListProps, WithId } from '../../../lazy-list'
import { LazyListLoader, LazyListRequestItems } from '../../../lazy-list/lazy-list-loader'
import { LoadingLogoIcon } from '../../../loading-logo-icon'
import { ImageLoader } from '../../image-loader'
import { CreateItemsFromSelection, MAX_SELECTION } from '../..'
import { SelectAll } from '../select-all'
import styles from './styles.module.css'

export type CollectionListColumn =
  | 'creator'
  | 'license'
  | 'uploader'
  | 'published'
  | 'views'
  | 'dimensions'

const COLUMN_LABEL: Record<CollectionListColumn, string> = {
  creator: 'Creator',
  license: 'License',
  uploader: 'Uploader',
  published: 'Published',
  views: 'Views',
  dimensions: 'Dimensions',
}

const COLUMN_WIDTH: Record<CollectionListColumn, string> = {
  creator: '130px',
  license: '130px',
  uploader: '130px',
  published: '110px',
  views: '60px',
  dimensions: '110px',
}

// The platform-agnostic row shape every collection list maps its own item type into.
export interface CollectionListItem {
  image?: string | null
  fallbackIcon?: IconName
  title: string
  creator?: string
  license?: string
  uploader?: string
  published?: string
  views?: number
  dimensions?: { width: number; height: number }
}

function renderColumnValue(
  column: CollectionListColumn,
  item: CollectionListItem,
  textVariant: TypographyName | undefined,
) {
  switch (column) {
    case 'creator':
      return (
        <Text lineClamp={2} variant={textVariant}>
          {item.creator}
        </Text>
      )
    case 'license':
      return <Text variant={textVariant}>{item.license}</Text>
    case 'uploader':
      return (
        <Text lineClamp={2} variant={textVariant}>
          {item.uploader}
        </Text>
      )
    case 'published':
      return (
        <Text variant={textVariant}>
          {item.published &&
            intlFormat(item.published, { day: 'numeric', month: 'short', year: 'numeric' })}
        </Text>
      )
    case 'views':
      return (
        <Text className={styles.views} variant={textVariant}>
          {item.views !== undefined &&
            new Intl.NumberFormat('en-US', {
              notation: 'compact',
              compactDisplay: 'short',
            }).format(item.views)}
        </Text>
      )
    case 'dimensions':
      return (
        <Text variant={textVariant} style={{ overflowWrap: 'anywhere' }}>
          {item.dimensions && `${item.dimensions.width}×${item.dimensions.height}`}
        </Text>
      )
  }
}

// Caches everything fetched so far, indexed by absolute position, so autoReload's periodic
// re-request of an already-loaded window is served from here instead of hitting the rate-limited
// external APIs again. Assumes the list only ever requests sequential windows (no gaps).
class CachedItemsRequest<T> {
  readonly items: T[] = []
  private total: number | undefined

  constructor(private readonly requestItems: LazyListRequestItems<T>) {}

  request: LazyListRequestItems<T> = async (skip, limit, signal) => {
    const cachedWindow = this.items.slice(skip, skip + limit)
    if (this.total !== undefined && cachedWindow.length === limit) {
      return { skip, total: this.total, data: cachedWindow }
    }

    const response = await this.requestItems(skip, limit, signal)
    this.total = response.total

    response.data.forEach((item, i) => {
      this.items[skip + i] = item
    })

    return response
  }
}

export interface BaseCollectionListProps<T extends WithId> extends Pick<
  LazyListProps<T>,
  'requestItems' | 'windowSize' | 'loadingEdgeProximity' | 'autoReload'
> {
  mdOrLess: boolean
  columns: CollectionListColumn[]
  detailsGroupName: string
  header?: ReactNode
  toListItem: (item: T) => CollectionListItem
  toTapestryItem: (item: T) => Promise<ItemCreateDto | null>
  selectedIndices: Set<number>
  selectItems: (indices: number[]) => void
  deselectItem: (index: number) => void
  deselectAllItems: () => void
  createItemsFromSelectionRef: RefObject<CreateItemsFromSelection | undefined>
  emptyPlaceholder: ReactNode
}

export function BaseCollectionList<T extends WithId>({
  mdOrLess,
  columns,
  detailsGroupName,
  header,
  toListItem,
  toTapestryItem,
  selectedIndices,
  selectItems,
  deselectItem,
  deselectAllItems,
  createItemsFromSelectionRef,
  emptyPlaceholder,
  requestItems,
  ...lazyListProps
}: BaseCollectionListProps<T>) {
  const textVariant = mdOrLess ? 'bodyXs' : undefined

  const [listLoader, setListLoader] = useState<LazyListLoader<T> | null>(null)
  const state = useObservable(listLoader)
  const total = state?.total

  // A new cache for every requestItems, so items of a previous query are never reused.
  const cachedRequest = useMemo(() => new CachedItemsRequest(requestItems), [requestItems])

  // Reassigned every render (not just once) so it always reflects the latest selection -- same
  // "keep a ref synced" pattern as usePropRef.
  createItemsFromSelectionRef.current = async () => {
    const items = [...selectedIndices].sort((a, b) => a - b).map((i) => cachedRequest.items[i])
    return compact(await Promise.all(items.map(toTapestryItem)))
  }

  const selectedCount = selectedIndices.size
  const maxSelectable = Math.min(total ?? 0, MAX_SELECTION)
  const allSelected = maxSelectable > 0 && selectedCount >= maxSelectable

  // The list loads only its first page up front, so selecting all may need to fetch more items.
  const { trigger: selectAllItems, loading: selectingAll } = useAsyncAction(async ({ signal }) => {
    if (cachedRequest.items.length < maxSelectable) {
      await cachedRequest.request(0, maxSelectable, signal)
    }
    const count = Math.min(cachedRequest.items.length, maxSelectable)
    selectItems(Array.from({ length: count }, (_, i) => i))
  })

  const selectAll = (
    <SelectAll
      checked={allSelected}
      onChange={() => (allSelected ? deselectAllItems() : selectAllItems())}
      loading={selectingAll}
      total={total}
      classes={{ root: mdOrLess ? styles.mobileSelectAll : undefined, checkbox: styles.checkbox }}
      textVariant={textVariant}
    />
  )

  const detailsHeader = (
    <>
      {columns.map((column) => (
        <Text key={column} variant={textVariant} className={styles.bold}>
          {COLUMN_LABEL[column]}
        </Text>
      ))}
    </>
  )

  return (
    <div
      className={styles.root}
      style={
        {
          '--detail-columns': columns.map((column) => COLUMN_WIDTH[column]).join(' '),
          '--detail-column-count': columns.length,
        } as CSSProperties
      }
    >
      {!mdOrLess && (
        <div className={clsx(styles.collectionItem, styles.header)}>
          {selectAll}
          {detailsHeader}
        </div>
      )}
      <LazyList
        {...lazyListProps}
        requestItems={cachedRequest.request}
        onLoaderInitialized={setListLoader}
        header={
          mdOrLess ? (
            <>
              {!state?.skip && header}
              {selectAll}
            </>
          ) : (
            header
          )
        }
        renderItem={(item, rowIndex) => {
          const listItem = toListItem(item)
          const checked = selectedIndices.has(rowIndex)
          const indexDigits = String(rowIndex + 1).length
          const itemSummary = (
            <Checkbox
              checked={checked}
              onChange={() => (checked ? deselectItem(rowIndex) : selectItems([rowIndex]))}
              classes={{ checkbox: styles.checkbox }}
              disabled={!checked && selectedCount >= MAX_SELECTION}
              label={{
                content: (
                  <>
                    <Text
                      variant={textVariant}
                      className={styles.itemIndex}
                      style={{ minWidth: `${Math.max(30, (indexDigits + 1) * 10)}px` }}
                    >
                      {rowIndex + 1}.
                    </Text>
                    <ImageLoader
                      className={styles.itemImage}
                      image={listItem.image}
                      fallbackIcon={listItem.fallbackIcon}
                      title={listItem.title}
                    />
                    <Text lineClamp={2} variant={textVariant}>
                      {listItem.title}
                    </Text>
                  </>
                ),
                position: 'after',
              }}
            />
          )

          const itemDetails = (
            <>
              {columns.map((column) => (
                <span key={column}>{renderColumnValue(column, listItem, textVariant)}</span>
              ))}
            </>
          )

          return mdOrLess ? (
            <details className={styles.detailsElement} name={detailsGroupName}>
              <summary className={styles.collectionItem}>
                {itemSummary}
                <Icon component="div" icon="arrow_forward_ios" className={styles.detailsIcon} />
              </summary>
              <div className={styles.itemDetails}>
                {detailsHeader}
                {itemDetails}
              </div>
            </details>
          ) : (
            <div className={styles.collectionItem}>
              {itemSummary}
              {itemDetails}
            </div>
          )
        }}
        emptyPlaceholder={emptyPlaceholder}
        loadingIndicator={<LoadingLogoIcon className={styles.loadingIndicator} />}
      />
    </div>
  )
}
