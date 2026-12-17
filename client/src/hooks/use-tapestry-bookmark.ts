import { TapestryBookmarkDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry-bookmark'
import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { resource } from '../services/rest-resources'
import { useState } from 'react'

interface UseTapestryBookmarkOptions {
  tapestryId: string
  userId?: string
}

export function useTapestryBookmark({ tapestryId, userId }: UseTapestryBookmarkOptions) {
  const [bookmark, setBookmark] = useState<TapestryBookmarkDto>()

  const { loading: initiallyLoading } = useAsync(
    async ({ signal }) => {
      if (!userId) {
        return
      }
      setBookmark(
        (
          await resource('tapestryBookmarks').list(
            { filter: { 'tapestryId:eq': tapestryId, 'userId:eq': userId }, limit: 1 },
            { signal },
          )
        ).data.at(0),
      )
    },
    [tapestryId, userId],
    { initiallyLoading: true },
  )

  const { toggleBookmark, loading: toggling } = useToggleTapestryBookmark(tapestryId)

  const loading = initiallyLoading || toggling

  return {
    isBookmarked: !!bookmark,
    loading,
    toggleBookmark: async () => {
      if (!loading) {
        setBookmark(await toggleBookmark(!!bookmark, bookmark?.id))
      }
    },
  }
}

export function useToggleTapestryBookmark(tapestryId: string) {
  const { perform, loading } = useAsyncAction(
    async (
      { signal },
      isBookmarked: boolean,
      bookmarkId?: string,
    ): Promise<TapestryBookmarkDto | undefined> => {
      if (!isBookmarked) {
        return resource('tapestryBookmarks').create({ tapestryId }, undefined, { signal })
      }
      const id =
        bookmarkId ??
        (
          await resource('tapestryBookmarks').list(
            { filter: { 'tapestryId:eq': tapestryId }, limit: 1 },
            { signal },
          )
        ).data.at(0)?.id
      if (id) {
        await resource('tapestryBookmarks').destroy({ id }, { signal })
      }
    },
  )

  return { toggleBookmark: perform, loading }
}
