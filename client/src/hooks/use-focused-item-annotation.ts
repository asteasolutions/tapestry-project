import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import { useTapestryData } from '../pages/tapestry/tapestry-providers'
import { TapestrySearchParams } from '../pages/tapestry/view-model'

export function useFocusedItemAnnotation(itemId: string) {
  const annotations = useTapestryData(`items.${itemId}.dto`)?.annotations
  const { params, locationState } = useNavigationState<TapestrySearchParams>()
  const focusedAnnotationId = params.focus === itemId ? params.annotationId : undefined

  return {
    focusedAnnotationId,
    focusedAnnotation: annotations?.find((a) => a.id === focusedAnnotationId),
    navigationTimestamp: locationState?.timestamp,
  }
}
