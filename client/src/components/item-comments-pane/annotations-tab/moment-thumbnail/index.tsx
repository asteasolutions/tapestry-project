import { useState } from 'react'
import { useMediaSource } from 'tapestry-core-client/src/components/lib/hooks/use-media-source'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import styles from './styles.module.css'

interface MomentThumbnailProps {
  itemDto: ItemDto
  time: number
}

export function MomentThumbnail({ itemDto, time }: MomentThumbnailProps) {
  const src = useMediaSource(itemDto.type === 'video' ? itemDto.source : null)
  const [failedSrc, setFailedSrc] = useState<string>()

  return (
    <div className={styles.root}>
      {/* if the video thumbnail cannot be displayed for some reason, render an icon */}
      <Icon icon={itemDto.type === 'video' ? 'videocam' : 'volume_up'} size={16} />
      {src && src !== failedSrc && (
        <video
          src={`${src}#t=${time}`}
          preload="metadata"
          crossOrigin="anonymous"
          muted
          playsInline
          controls={false}
          tabIndex={-1}
          aria-hidden
          disablePictureInPicture
          disableRemotePlayback
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  )
}
