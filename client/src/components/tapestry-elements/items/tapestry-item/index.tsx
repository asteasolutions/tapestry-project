import clsx from 'clsx'
import { ReactNode, useEffect } from 'react'
import { useObservable } from 'tapestry-core-client/src/components/lib/hooks/use-observable'
import { TapestryItem as BaseTapestryItem } from 'tapestry-core-client/src/components/tapestry/items/tapestry-item'
import { computeRestrictedScale } from 'tapestry-core-client/src/view-model/utils'
import { Size } from 'tapestry-core/src/lib/geometry'
import { idMapToArray } from 'tapestry-core/src/utils'
import {
  useTapestryData,
  useTapestryDataSyncCommands,
} from '../../../../pages/tapestry/tapestry-providers'
import { SUPPORTING_ANNOTATION_ITEM_TYPES } from 'tapestry-shared/src/utils'
import { usePoll } from '../../../../hooks/use-poll'
import { itemUpload } from '../../../../services/item-upload'
import { UploadingPlaceholder } from '../../../uploading-placeholder'
import { ResizeHandles } from '../../resize-handles'
import { CommentsIndicator } from '../comments-indicator'
import styles from './styles.module.css'

export interface TapestryItemProps {
  id: string
  children: ReactNode
  halo: ReactNode
  commentsIndicatorActions?: ReactNode
}

export function TapestryItem({ id, children, halo, commentsIndicatorActions }: TapestryItemProps) {
  const dto = useTapestryData(`items.${id}.dto`)!
  const resizeState = useTapestryData(`items.${id}.resizeState`)
  const { interactiveElement, interactionMode, screenshotMode } = useTapestryData([
    'interactiveElement',
    'interactionMode',
    'screenshotMode',
    'viewport',
  ])
  const isEditMode = interactionMode === 'edit'

  const isContentInteractive = id === interactiveElement?.modelId
  const commentsCount = useTapestryData(`items.${id}.commentThread`)?.size ?? 0
  const showCommentsIndicator = !screenshotMode && (isContentInteractive || commentsCount > 0)

  const { reload } = useTapestryDataSyncCommands()
  const shouldLoadAnnotations =
    isContentInteractive && SUPPORTING_ANNOTATION_ITEM_TYPES.includes(dto.type)
  useEffect(() => {
    if (shouldLoadAnnotations) {
      reload({ items: [id] })
    }
  }, [shouldLoadAnnotations, reload, id])

  usePoll({
    callback: () => reload({ items: [id] }),
    interval: 10_000,
    paused: isEditMode || !isContentInteractive || dto.type !== 'text',
  })

  // @ts-expect-error TS wants us to check for a media item
  const item = useObservable(itemUpload).find((i) => i.objectUrl === dto.source)

  return (
    <BaseTapestryItem
      id={id}
      halo={halo}
      classes={{
        root: styles.root,
        hitArea: styles.hitArea,
      }}
      title={<span>{dto.title}</span>}
      overlay={
        <>
          {(item?.state === 'pending' || item?.state === 'uploading') && <UploadingPlaceholder />}
          {isEditMode && isContentInteractive && <ResizeHandles withRelAnchors />}
          {resizeState && (
            <ResizeIndicators
              size={dto.size}
              minSize={resizeState.minSize}
              maxSize={resizeState.maxSize}
            />
          )}
          {showCommentsIndicator && (
            <CommentsIndicator itemId={id}>
              {isContentInteractive && commentsIndicatorActions}
            </CommentsIndicator>
          )}
        </>
      }
    >
      {children}
    </BaseTapestryItem>
  )
}

interface ResizeIndicatorsProps {
  size: Size
  minSize: Size
  maxSize: Size
}

function ResizeIndicators({ size, minSize, maxSize }: ResizeIndicatorsProps) {
  const { viewport, items } = useTapestryData(['viewport', 'items'])

  const { scale } = viewport.transform
  const indicatorsScale = computeRestrictedScale(viewport, idMapToArray(items)) / scale

  const isRestrictedWidth = size.width === minSize.width || size.width === maxSize.width
  const isRestrictedHeight = size.height === minSize.height || size.height === maxSize.height

  return (
    <div
      className={clsx(styles.resizeIndicators, {
        [styles.restrictedWidth]: isRestrictedWidth,
        [styles.restrictedHeight]: isRestrictedHeight,
      })}
      style={{ '--scale': indicatorsScale } as React.CSSProperties}
      inert
    />
  )
}
