import { clamp, isEqual } from 'lodash-es'
import { useRef, useState, CSSProperties, useEffect, RefObject, useImperativeHandle } from 'react'
import { usePropRef } from '../hooks/use-prop-ref'
import styles from './styles.module.css'
import { CONTROL_BAR_MIN_WIDTH, CONTROL_BAR_WIDTH, ControlBar, MediaMarker } from './control-bar'
import clsx from 'clsx'
import { Id } from 'tapestry-core/src/data-format/schemas/common'
import { Icon } from '../icon'
import { Size } from 'tapestry-core/src/lib/geometry'
import { getItemOverlayScale } from '../../../view-model/utils'

type ComponentType = 'video' | 'audio'
type MediaElement<T extends ComponentType> = T extends 'video' ? HTMLVideoElement : HTMLAudioElement
type MediaEvent<T extends ComponentType> = React.SyntheticEvent<MediaElement<T>>

const PLAY_BUTTON_MIN_SIDE = 300
const FULLSCREEN_MAX_SCALE = 1.5

export interface MediaOptions {
  autoplay?: boolean | 'muted' | 'play' | 'any'
  src: string
  mediaType?: string
  controls?: boolean
  preload?: 'none' | 'metadata' | 'auto'
  crossorigin?: 'anonymous' | 'use-credentials'
  audioOnlyMode?: boolean
  audioPosterMode?: boolean
  poster?: string
  playbackRates?: number[]
  inactivityTimeout?: number
}

export type { MediaMarker } from './control-bar'

// The `startTime` URL param can't be used - the value won't change:
export interface MediaPlayerApi {
  pause: () => void
  seek: (time: number) => void
}

export interface MediaPlayerProps<T extends ComponentType, Component = MediaElement<T>> {
  id: Id
  component: T
  options: MediaOptions
  startTime: number
  stopTime?: number
  style?: CSSProperties
  onPlay?: React.ReactEventHandler<Component>
  onPause?: React.ReactEventHandler<Component>
  onEnded?: React.ReactEventHandler<Component>
  onSeeked?: React.ReactEventHandler<Component>
  onLoadedMetadata?: React.ReactEventHandler<Component>
  isInteractive: boolean
  thumbnail?: string
  size?: Size
  markers?: MediaMarker[]
  onMarkerClick?: (id: string) => void
  onTimeChange?: (time: number) => void
  apiRef?: RefObject<MediaPlayerApi | null>
}

export function MediaPlayer<T extends 'video' | 'audio'>({
  id,
  component,
  options,
  startTime,
  stopTime,
  style,
  onPlay,
  onPause,
  onEnded,
  onSeeked,
  onLoadedMetadata,
  isInteractive,
  thumbnail,
  size,
  markers,
  onMarkerClick,
  onTimeChange,
  apiRef,
}: MediaPlayerProps<T>) {
  const mediaRef = useRef<MediaElement<T> | null>(null)
  const [volume, setVolume] = useState<number>(1)
  const [playbackRate, setPlaybackRate] = useState<number>(1)
  const isAudio = component === 'audio' || options.audioOnlyMode
  const [isFullscreen, setIsFullscreen] = useState(false)

  const scaleSize = isFullscreen ? { width: innerWidth, height: innerHeight } : size
  const maxScale = isFullscreen ? FULLSCREEN_MAX_SCALE : Infinity
  const controlBarScale = scaleSize
    ? Math.min(
        scaleSize.width / clamp(scaleSize.width, CONTROL_BAR_MIN_WIDTH, CONTROL_BAR_WIDTH),
        maxScale,
      )
    : undefined
  const playButtonScale = scaleSize
    ? Math.min(
        getItemOverlayScale(scaleSize),
        Math.min(scaleSize.width, scaleSize.height) / PLAY_BUTTON_MIN_SIDE,
        maxScale,
      )
    : undefined

  const autoStop = useRef(!!stopTime)
  const [currentPlaybackInterval, setCurrentPlaybackInterval] = useState({ startTime, stopTime })
  const intervalRef = usePropRef(currentPlaybackInterval)

  const [currentTime, setCurrentTime] = useState<number>(0)
  const [duration, setDuration] = useState<number>(0)
  const [isOver, setIsOver] = useState<boolean>(false)

  const [isMoving, setIsMoving] = useState<boolean>(false)
  const [isHovering, setIsHovering] = useState<boolean>(false)
  const [isSubmenuOpen, setIsSubmenuOpen] = useState<boolean>(false)

  const mouseMoveTimer = useRef<number>(undefined)

  if (!isEqual(currentPlaybackInterval, { startTime, stopTime })) {
    setCurrentPlaybackInterval({ startTime, stopTime })
    autoStop.current = true
    if (mediaRef.current) {
      mediaRef.current.currentTime = startTime
      mediaRef.current.pause()
    }
  }

  const onTimeUpdate = () => {
    if (!mediaRef.current) {
      return
    }

    const { startTime, stopTime } = intervalRef.current
    const currentTime = mediaRef.current.currentTime
    if (autoStop.current && stopTime && (currentTime >= stopTime || currentTime < startTime)) {
      // If the playback goes outside the interval for any reason (either natural playback or seeking)
      // we are pausing the auto stop functionality
      autoStop.current = false
      // If the playback naturally reached the stop time we pause the video
      if (currentTime >= stopTime && !mediaRef.current.seeking) {
        mediaRef.current.pause()
      }
    }

    setCurrentTime(currentTime)
    onTimeChange?.(currentTime)
    setIsOver(currentTime === duration)
  }

  const handleLoadedMetadata = (e: MediaEvent<T>) => {
    if (!mediaRef.current) {
      return
    }
    mediaRef.current.currentTime = intervalRef.current.startTime
    setDuration(mediaRef.current.duration)
    setIsOver(currentTime === duration)
    onLoadedMetadata?.(e)
  }

  const [isPlaying, setIsPlaying] = useState(false)
  const [hasPlayed, setHasPlayed] = useState(false)
  const [loadedThumbnail, setLoadedThumbnail] = useState<string>()

  const isThumbnailLoaded = !!thumbnail && loadedThumbnail === thumbnail
  const shouldDisplayVideo = isPlaying || (hasPlayed && !isThumbnailLoaded)

  const handlePlay = (e: MediaEvent<T>) => {
    setIsPlaying(true)
    setHasPlayed(true)
    onPlay?.(e)
  }

  const handlePause = (e: MediaEvent<T>) => {
    setIsPlaying(false)
    onPause?.(e)
  }

  const handleEnded = (e: MediaEvent<T>) => {
    setIsPlaying(false)
    onEnded?.(e)
  }

  const togglePlay = async () => {
    if (!mediaRef.current) {
      return
    }

    if (mediaRef.current.paused) {
      await mediaRef.current.play()
    } else {
      mediaRef.current.pause()
    }
  }

  const onSeek = (time: number) => {
    if (mediaRef.current) {
      mediaRef.current.currentTime = time
      setCurrentTime(time)
      onTimeChange?.(time)
      setIsOver(currentTime === duration)
    }
  }

  useImperativeHandle(apiRef, () => ({
    pause: () => mediaRef.current?.pause(),
    seek: (time) => {
      autoStop.current = false
      onSeek(time)
    },
  }))

  const onVolumeChange = (newVolume: number) => {
    if (mediaRef.current) {
      mediaRef.current.volume = newVolume
      mediaRef.current.muted = newVolume === 0
      setVolume(newVolume)
    }
  }

  const onPlaybackRateChange = (newRate: number) => {
    if (mediaRef.current) {
      mediaRef.current.playbackRate = newRate
      setPlaybackRate(newRate)
    }
  }

  useEffect(() => {
    const onFullscreenChange = () => {
      const fullscreenContainer = mediaRef.current?.parentElement
      setIsFullscreen(!!fullscreenContainer && document.fullscreenElement === fullscreenContainer)
    }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [mediaRef])

  const toggleFullscreen = async () => {
    const fullscreenContainer = mediaRef.current?.parentElement
    if (!fullscreenContainer) return

    if (document.fullscreenElement === fullscreenContainer) {
      await document.exitFullscreen()
    } else {
      await fullscreenContainer.requestFullscreen()
    }
  }

  const previousVolumeRef = useRef<number>(1)
  const toggleMute = () => {
    if (volume > 0) {
      previousVolumeRef.current = volume
      onVolumeChange(0)
    } else {
      onVolumeChange(previousVolumeRef.current > 0 ? previousVolumeRef.current : 1)
    }
  }

  const mediaProps = {
    onLoadedMetadata: handleLoadedMetadata,
    onTimeUpdate,
    onPlay: handlePlay,
    onPause: handlePause,
    onEnded: handleEnded,
    onSeeked,
  }

  return (
    <div
      className={clsx(styles.root, { [styles.audioOnly]: isAudio })}
      style={style}
      onMouseMove={() => {
        setIsMoving(true)
        clearTimeout(mouseMoveTimer.current)
        mouseMoveTimer.current = window.setTimeout(() => {
          setIsMoving(false)
        }, 3000)
      }}
    >
      {isAudio ? (
        <audio ref={mediaRef} {...mediaProps} src={options.src} style={{ display: 'none' }} />
      ) : (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          {...mediaProps}
          controls={false}
          style={{
            display: shouldDisplayVideo ? 'block' : 'none',
            width: '100%',
            height: '100%',
          }}
          className={styles.video}
          crossOrigin="anonymous"
        >
          <source src={options.src} type={options.mediaType || 'video/mp4'} />
        </video>
      )}
      {thumbnail && (
        <img
          src={thumbnail}
          onLoad={() => setLoadedThumbnail(thumbnail)}
          onError={() => setLoadedThumbnail(thumbnail)}
          // Images that may be loaded via `fetch` elsewhere must always be loaded with CORS policy "anonymous"
          // in order to prevent cached CORS header errors in Chrome.
          crossOrigin="anonymous"
          alt="Video thumbnail"
          style={{
            display: shouldDisplayVideo && !isAudio ? 'none' : 'block',
            height: '100%',
            width: '100%',
            objectFit: 'cover',
            pointerEvents: 'none',
          }}
        />
      )}
      {!isAudio && isInteractive && (
        <div className={styles.playArea} onClick={() => void togglePlay()}>
          {!isPlaying && (
            <div
              className={styles.playButton}
              style={{
                transform: playButtonScale ? `scale(${playButtonScale})` : undefined,
              }}
            >
              <Icon icon="play_arrow" filled />
            </div>
          )}
        </div>
      )}
      <div
        className={styles.controlBar}
        style={
          controlBarScale !== undefined
            ? ({
                '--control-bar-scale': controlBarScale,
              } as CSSProperties)
            : undefined
        }
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        <ControlBar
          isOpen={
            isAudio || (isInteractive && (isMoving || (isHovering && isSubmenuOpen) || !isPlaying))
          }
          isPlaying={isPlaying}
          togglePlay={togglePlay}
          currentTime={currentTime}
          duration={duration}
          isOver={isOver}
          onSeek={onSeek}
          volume={volume}
          onVolumeChange={onVolumeChange}
          toggleMute={toggleMute}
          playbackRate={playbackRate}
          onPlaybackRateChange={onPlaybackRateChange}
          toggleFullScreen={toggleFullscreen}
          isFullscreen={isFullscreen}
          mediaId={id}
          scale={controlBarScale}
          markers={markers}
          onMarkerClick={onMarkerClick}
          onSubmenuChange={setIsSubmenuOpen}
        />
      </div>
    </div>
  )
}
