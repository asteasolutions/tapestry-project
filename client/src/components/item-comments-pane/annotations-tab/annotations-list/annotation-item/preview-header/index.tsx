import { ReactNode } from 'react'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import { formatMediaTime } from 'tapestry-core/src/lib/string'
import { ItemDto } from 'tapestry-shared/src/data-transfer/resources/dtos/item'
import { MomentThumbnail } from '../../../moment-thumbnail'
import styles from './styles.module.css'

interface PreviewHeaderProps {
  itemDto: ItemDto
  startTime: number | null
  children?: ReactNode
}

export function PreviewHeader({ itemDto, startTime, children }: PreviewHeaderProps) {
  return (
    <Text component="div" variant="bodySm" className={styles.root}>
      {startTime !== null && (
        <>
          <MomentThumbnail itemDto={itemDto} time={startTime} />
          <Icon icon="play_arrow" filled size={14} />
          {formatMediaTime(startTime)}
        </>
      )}
      {children}
    </Text>
  )
}
