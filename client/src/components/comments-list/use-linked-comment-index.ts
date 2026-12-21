import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { resource } from '../../services/rest-resources'
import { TapestrySearchParams } from '../../pages/tapestry/view-model'
import { CommentsListProps } from '.'

interface LinkedCommentIndex {
  commentId?: string
  index: number
}

let lastHandledNavigation: number | undefined | 'none' = 'none'

export function useLinkedCommentIndex(
  tapestryId: string,
  contextType: CommentsListProps['contextType'],
  contextId: string,
): LinkedCommentIndex | undefined {
  const { params, locationState } = useNavigationState<TapestrySearchParams>()
  const { commentId } = params
  const navigationTimestamp = locationState?.timestamp

  const { data } = useAsync<LinkedCommentIndex>(
    async ({ signal }) => {
      if (!commentId) {
        return { index: 0 }
      }
      if (navigationTimestamp === lastHandledNavigation) {
        return { commentId, index: 0 }
      }
      try {
        const linked = await resource('comments').read({ id: commentId }, {}, { signal })
        const comment =
          linked.contextType === 'comment'
            ? await resource('comments').read({ id: linked.contextId }, {}, { signal })
            : linked

        if (comment.contextType !== contextType || comment.contextId !== contextId) {
          return { commentId, index: 0 }
        }

        const { total } = await resource('comments').list(
          {
            filter: {
              'tapestryId:eq': tapestryId,
              'contextType:eq': contextType,
              [`${contextType}Id:eq`]: contextId,
              'createdAt:gt': comment.createdAt.toISOString(),
            },
            limit: 0,
          },
          { signal },
        )
        lastHandledNavigation = navigationTimestamp
        return { commentId, index: total }
      } catch (error) {
        if (signal.aborted) throw error
        return { commentId, index: 0 }
      }
    },
    [commentId, navigationTimestamp, tapestryId, contextType, contextId],
  )

  if (!commentId) {
    return { index: 0 }
  }
  return data?.commentId === commentId ? data : undefined
}
