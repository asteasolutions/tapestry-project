import styles from './styles.module.css'
import { ReactNode, useMemo, useRef, useState } from 'react'
import { Navigate, useLocation, useParams } from 'react-router'
import { useSession } from '../../layouts/session'
import { LazyListLoader } from '../../components/lazy-list/lazy-list-loader'
import { backgroundTasks } from '../../services/background-tasks'
import { BackgroundTasksPanel } from '../../components/background-tasks-panel'
import { dataTransferToFiles } from '../../stage/data-transfer-handler'
import { TYPE } from 'tapestry-core/src/data-format/export'
import { useObservable } from 'tapestry-core-client/src/components/lib/hooks/use-observable'
import { TapestryList, TapestryListEntry } from './tapestry-list'
import { SnackbarData } from 'tapestry-core-client/src/view-model'
import { Snackbar } from 'tapestry-core-client/src/components/lib/snackbar/index'
import {
  ListParamsInputDto,
  SortDirection,
} from 'tapestry-shared/src/data-transfer/resources/dtos/common'
import { userSettings } from '../../services/user-settings'
import { DropArea } from 'tapestry-core-client/src/components/lib/drop-area'
import { Breakpoint, useResponsive } from '../../providers/responsive-provider'
import { TapestryListControls } from './tapestry-list-controls'
import { dashboardPath } from '../../utils/paths'
import { CreateTapestryDialog } from '../../components/create-tapestry-dialog'
import { useWeavingCircleBanner, WeavingCircleBannerCard } from './weaving-circle-banner-card'
import { HomeEmptyState, HomeGalleryPreview } from './onboarding/home-empty-state'
import { BookmarksEmptyState, BookmarksGalleryPreview } from './onboarding/bookmarks-empty-state'
import { SharedEmptyState } from './onboarding/shared-empty-state'

const GALLERY_PREVIEW_HIDE_THRESHOLD = 3

const SORT_BY = ['latest', 'title', 'lastSeen'] as const

export type SortBy = (typeof SORT_BY)[number]

export const GUEST_SORT_BY: SortBy[] = ['latest', 'title']

export type DashboardSection = 'home' | 'shared' | 'public' | 'bookmarks'

const CUSTOM_CRITERIA: Partial<Record<DashboardSection, Partial<Record<SortBy, string>>>> = {
  home: {
    latest: 'createdAt',
  },
  bookmarks: {
    latest: 'createdAt',
  },
  shared: {
    latest: 'firstSeen',
  },
  public: {
    latest: 'galleryPosition',
  },
}

// Criteria whose natural ("descending" in the UI) order is ascending
const INVERTED_CRITERIA = new Set(['galleryPosition'])

function listOrder(criterion: string, direction: SortDirection) {
  const descending = INVERTED_CRITERIA.has(criterion) ? direction === 'asc' : direction === 'desc'
  return `${descending ? '-' : ''}${criterion}`
}

function createTapestryFilter(
  section: DashboardSection,
  searchTerm: string,
  userId?: string | null,
) {
  const listFilter: ListParamsInputDto['filter'] = { 'title:icontains': searchTerm }
  if (section === 'public') {
    listFilter['featured:eq'] = 'true'
  } else if (userId) {
    if (section === 'home') {
      listFilter['ownerId:eq'] = userId
    } else if (section === 'shared') {
      listFilter['sharedWith:eq'] = userId
    } else {
      listFilter['bookmarkedBy:eq'] = userId
    }
  }

  return listFilter
}

function getSavedSortCriterion(loggedIn: boolean): SortBy {
  return (
    (loggedIn ? SORT_BY : GUEST_SORT_BY).find(
      (sortBy) => sortBy === userSettings.currentSettings.sortBy,
    ) ?? GUEST_SORT_BY[0]
  )
}

export function Dashboard() {
  const { user } = useSession()
  const { section } = useParams<{ section: DashboardSection }>()
  const location = useLocation()

  const [creatingTapestry, setCreatingTapestry] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const [sortCriterion, setSortCriterion] = useState<SortBy>(getSavedSortCriterion(!!user))
  const [sortDirection, setSortDirection] = useState<SortDirection>(
    userSettings.currentSettings.sortDirection,
  )

  const userIdRef = useRef(user?.id)

  if (userIdRef.current !== user?.id) {
    userIdRef.current = user?.id
    setSortCriterion(getSavedSortCriterion(!!user))
    setSortDirection(userSettings.currentSettings.sortDirection)
  }

  const [initialPrompt, setInitialPrompt] = useState(location.state as SnackbarData | undefined)

  const [prevSection, setPrevSection] = useState(section)
  if (section !== prevSection) {
    setPrevSection(section)
    setSearchTerm('')
  }

  const [tapestryLoader, setTapestryLoader] = useState<LazyListLoader<TapestryListEntry> | null>(
    null,
  )
  const tapestryListState = useObservable(tapestryLoader)
  const tapestryFilter = useMemo(
    () => (section ? createTapestryFilter(section, searchTerm, user?.id) : {}),
    [section, searchTerm, user?.id],
  )

  // Reload the list whenever an import or a duplication completes, so that the new tapestry shows up
  useObservable(backgroundTasks, (_oldValue, _newValue, patches) => {
    const tapestryCreated = patches.some(
      ({ path, value }) =>
        (path[0] === 'imports' || path[0] === 'forks') &&
        path.at(-1) === 'status' &&
        value === 'complete',
    )
    if (tapestryCreated) {
      void tapestryLoader?.reload()
    }
  })

  const smOrLess = useResponsive() <= Breakpoint.SM

  const weavingCircleBanner = useWeavingCircleBanner()
  const showBanner = weavingCircleBanner.visible && (section === 'home' || section === 'public')

  if (
    section !== 'public' &&
    !(user && (section === 'home' || section === 'shared' || section === 'bookmarks'))
  ) {
    return (
      <Navigate
        to={{ pathname: dashboardPath(user ? 'home' : 'public'), search: location.search }}
        replace
      />
    )
  }

  // The banner is counted as an item of the list
  const tapestryCount = tapestryListState
    ? tapestryListState.total - (showBanner && tapestryListState.total > 0 ? 1 : 0)
    : 0
  const listLoaded = tapestryListState?.state === 'idle' || tapestryListState?.state === 'reload'
  const showOnboarding = searchTerm === '' && section !== 'public'
  const showEmptyState = showOnboarding && listLoaded && tapestryCount === 0
  const showGalleryPreview =
    showOnboarding &&
    listLoaded &&
    tapestryCount > 0 &&
    tapestryCount < GALLERY_PREVIEW_HIDE_THRESHOLD

  const banner = showBanner && <WeavingCircleBannerCard onRemindLater={weavingCircleBanner.hide} />

  let emptyState: ReactNode
  let galleryPreview: ReactNode
  if (showOnboarding) {
    if (section === 'home') {
      emptyState = (
        <HomeEmptyState
          banner={banner}
          onNewTapestry={() => setCreatingTapestry(true)}
          onTapestryModified={() => tapestryLoader?.reload()}
        />
      )
      galleryPreview = <HomeGalleryPreview onTapestryModified={() => tapestryLoader?.reload()} />
    } else if (section === 'bookmarks') {
      emptyState = <BookmarksEmptyState onTapestryModified={() => tapestryLoader?.reload()} />
      galleryPreview = (
        <BookmarksGalleryPreview onTapestryModified={() => tapestryLoader?.reload()} />
      )
    } else {
      emptyState = <SharedEmptyState onNewTapestry={() => setCreatingTapestry(true)} />
    }
  }

  const tapestryListControls = !showEmptyState && (
    <TapestryListControls
      section={section}
      tapestryListState={tapestryListState && { ...tapestryListState, total: tapestryCount }}
      onSearchChanged={setSearchTerm}
      sortCriterion={sortCriterion}
      onSortCriterionChanged={setSortCriterion}
      sortDirection={sortDirection}
      onSortDirectionChanged={setSortDirection}
    />
  )

  return (
    <div className={styles.root}>
      <DropArea
        allowDrop={(items) => items.some((i) => i.type === TYPE)}
        classes={{ root: styles.dropArea }}
        disabled={!user}
        onDrop={async (e) => {
          const zips = (await dataTransferToFiles(e.dataTransfer)).filter((f) => f.type === TYPE)
          if (zips.length === 0) {
            return
          }
          void backgroundTasks.importTapestries(zips)
        }}
        title="Import your tapestry file"
        subtitle="Drag and drop to upload"
      >
        {!smOrLess && tapestryListControls}
        <TapestryList
          filter={tapestryFilter}
          orderBy={listOrder(
            CUSTOM_CRITERIA[section]?.[sortCriterion] ?? sortCriterion,
            sortDirection,
          )}
          onLoaderInitialized={setTapestryLoader}
          onNewTapestry={() => setCreatingTapestry(true)}
          showNewTapestryButton={section === 'home' && searchTerm === ''}
          banner={banner}
          header={smOrLess && tapestryListControls}
          emptyPlaceholder={emptyState}
          galleryPreview={
            showGalleryPreview &&
            galleryPreview && <div className={styles.galleryPreview}>{galleryPreview}</div>
          }
        />
      </DropArea>
      {creatingTapestry && <CreateTapestryDialog onCancel={() => setCreatingTapestry(false)} />}
      <BackgroundTasksPanel
        onCancelExport={(id) => backgroundTasks.cancelExport(id)}
        onClose={() => backgroundTasks.clearFinished()}
      />
      <Snackbar value={initialPrompt} onChange={() => setInitialPrompt(undefined)} />
    </div>
  )
}
