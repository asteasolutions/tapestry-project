import { useEffect, useRef, useState } from 'react'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { MediaMarker, MediaPlayerApi } from 'tapestry-core-client/src/components/lib/media-player'
import { useFocusElement } from 'tapestry-core-client/src/components/tapestry/hooks/use-focus-element'
import { useNavigationState } from 'tapestry-core-client/src/components/tapestry/hooks/use-navigation-state'
import {
  useDispatch,
  useTapestryData,
  useTapestryDataSyncCommands,
} from '../pages/tapestry/tapestry-providers'
import { EditorSidePaneType, TapestrySearchParams } from '../pages/tapestry/view-model'
import {
  setPendingAnnotation,
  setSidePane,
  setSnackbar,
} from '../pages/tapestry/view-model/store-commands/tapestry'
import { resource } from '../services/rest-resources'

export function useMediaAnnotationControls(itemId: string) {
  const dispatch = useDispatch()
  const annotations = useTapestryData(`items.${itemId}.dto`)?.itemAnnotations ?? []
  const { reload } = useTapestryDataSyncCommands()

  const apiRef = useRef<MediaPlayerApi>(null)
  const [currentTime, setCurrentTime] = useState(0)

  //TODO: fix the focus when new logic for focusing comes
  const focusElement = useFocusElement<TapestrySearchParams>()
  const { params, locationState } = useNavigationState<TapestrySearchParams>()
  const focusedAnnotationId = params.focus === itemId ? params.annotationId : undefined
  const focusedStartTime = annotations.find((a) => a.id === focusedAnnotationId)?.startTime
  const navigationTimestamp = locationState?.timestamp

  // Move the playback to the moment of the selected annotation
  useEffect(() => {
    if (focusedStartTime === undefined || focusedStartTime === null) {
      return
    }
    apiRef.current?.pause()
    apiRef.current?.seek(focusedStartTime)
  }, [focusedStartTime, navigationTimestamp])

  const openAnnotation = (annotationId: string) => {
    //TODO: change when focus logic changes
    focusElement(itemId, { annotationId })
    dispatch(setSidePane({ type: EditorSidePaneType.ItemAnnotations, data: { annotationId } }))
  }

  const moment = { annotationType: 'media', itemId, startTime: Math.floor(currentTime) } as const

  const { trigger: createPin, loading: creatingPin } = useAsyncAction(async ({ signal }) => {
    try {
      const pin = await resource('annotations').create(
        { ...moment, isHighlight: true },
        undefined,
        { signal },
      )
      reload({ items: [itemId] })
      openAnnotation(pin.id)
    } catch {
      dispatch(setSnackbar({ content: 'Error while creating pin', variant: 'error' }))
    }
  })

  const markers: MediaMarker[] = annotations.map((a) => ({
    id: a.id,
    time: a.startTime ?? 0,
    shape: a.isHighlight ? 'diamond' : 'circle',
    isActive: a.id === focusedAnnotationId,
  }))

  return {
    playerProps: {
      apiRef,
      markers,
      onMarkerClick: openAnnotation,
      onTimeChange: setCurrentTime,
    },
    toolbarProps: {
      currentTime,
      isCreatingPin: creatingPin,
      onPin: () => {
        apiRef.current?.pause()
        createPin()
      },
      onComment: () => {
        apiRef.current?.pause()
        dispatch(
          setPendingAnnotation({ ...moment, isHighlight: false }),
          setSidePane(EditorSidePaneType.ItemAnnotations),
        )
      },
    },
  }
}
