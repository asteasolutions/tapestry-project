import { useMediaSource } from 'tapestry-core-client/src/components/lib/hooks/use-media-source'
import { TapestryItemProps } from '..'
import { TapestryItem } from '../tapestry-item'
import { memo, useState } from 'react'
import { VideoItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { useTapestryData } from '../../../../pages/tapestry/tapestry-providers'
import { itemUpload } from '../../../../services/item-upload'
import { VideoItemPlayer } from 'tapestry-core-client/src/components/tapestry/items/video/player'
import { usePlayableItemToolbar } from '../../item-toolbar/use-playable-item-toolbar'
import { useMediaAnnotationControls } from '../../../../hooks/media-annotations/use-media-annotation-controls'
import { AnnotationToolbar } from '../annotation-toolbar'

export const VideoItem = memo(({ id }: TapestryItemProps) => {
  const dto = useTapestryData(`items.${id}.dto`) as VideoItemDto
  const src = useMediaSource(dto.source)
  const [duration, setDuration] = useState(0)

  const { toolbar } = usePlayableItemToolbar(dto, duration)
  const { playerProps, toolbarProps } = useMediaAnnotationControls(id)

  return (
    <TapestryItem
      id={id}
      halo={toolbar}
      overlay={<AnnotationToolbar itemId={id} {...toolbarProps} />}
    >
      <VideoItemPlayer
        id={id}
        {...playerProps}
        mediaType={itemUpload.type(src)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
      />
    </TapestryItem>
  )
})
