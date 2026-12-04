import { sortBy } from 'lodash-es'
import { useAsync } from 'tapestry-core-client/src/components/lib/hooks/use-async'
import { useDispatch, useTapestryData } from '../../pages/tapestry/tapestry-providers'
import { setItemAnnotations } from '../../pages/tapestry/view-model/store-commands/tapestry'
import { listAll, resource } from '../../services/rest-resources'

// both the player and the comments panel read the media annotations
export function useMediaAnnotations(itemId: string, enabled: boolean) {
  const dispatch = useDispatch()
  const annotations = useTapestryData(`items.${itemId}.annotations`)

  const { reload } = useAsync(
    async ({ signal }) => {
      if (!enabled) {
        return
      }
      const annotations = await listAll(
        resource('annotations'),
        { filter: { 'itemId:eq': itemId }, include: ['author', 'commentThread'] },
        signal,
      )
      const sorted = sortBy(annotations, [(a) => a.startTime ?? 0, (a) => (a.isHighlight ? 0 : 1)])
      dispatch(setItemAnnotations(itemId, sorted))
    },
    [dispatch, itemId, enabled],
  )

  return { annotations, reload }
}
