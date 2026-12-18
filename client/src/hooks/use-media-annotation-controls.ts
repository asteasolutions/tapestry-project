import { useEffect, useRef, useState } from 'react'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { MediaMarker, MediaPlayerApi } from 'tapestry-core-client/src/components/lib/media-player'
import {
  useDispatch,
  useTapestryData,
  useTapestryDataSyncCommands,
} from '../pages/tapestry/tapestry-providers'
import { EditorSidePaneType } from '../pages/tapestry/view-model'
import {
  setPendingAnnotation,
  setSidePane,
  setSnackbar,
} from '../pages/tapestry/view-model/store-commands/tapestry'
import { resource } from '../services/rest-resources'
import { useFocusedItemAnnotation } from './use-focused-item-annotation'
import { isMobile } from 'tapestry-core-client/src/lib/user-agent'

export function useMediaAnnotationControls(itemId: string) {
  const dispatch = useDispatch()
  const annotations = useTapestryData(`items.${itemId}.dto`)?.annotations ?? []
  const annotationsHidden = useTapestryData(`items.${itemId}.inlineCommentsHidden`)
  const { reload, reloadCommentThreads } = useTapestryDataSyncCommands()

  const apiRef = useRef<MediaPlayerApi>(null)
  const [currentTime, setCurrentTime] = useState(0)

  const { focusedAnnotationId, focusedAnnotation, navigationTimestamp } =
    useFocusedItemAnnotation(itemId)
  const focusedStartTime = focusedAnnotation?.startTime

  // Move the playback to the moment of the selected annotation
  useEffect(() => {
    if (focusedStartTime === undefined || focusedStartTime === null) {
      return
    }
    apiRef.current?.pause()
    apiRef.current?.seek(focusedStartTime)
  }, [focusedStartTime, navigationTimestamp])

  const openAnnotation = (annotationId: string, startTime?: number | null) => {
    if (typeof startTime === 'number') {
      apiRef.current?.pause()
      apiRef.current?.seek(startTime)
    }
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
      reloadCommentThreads()
      reload({ items: [itemId] })
      openAnnotation(pin.id)
    } catch {
      dispatch(setSnackbar({ content: 'Error while creating pin', variant: 'error' }))
    }
  })

  const markers: MediaMarker[] = (annotationsHidden || isMobile ? [] : annotations).map((a) => ({
    id: a.id,
    time: a.startTime ?? 0,
    shape: a.isHighlight ? 'diamond' : 'circle',
    isActive: a.id === focusedAnnotationId,
  }))

  return {
    playerProps: {
      apiRef,
      markers,
      onMarkerClick: (annotationId: string) =>
        openAnnotation(annotationId, annotations.find((a) => a.id === annotationId)?.startTime),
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
