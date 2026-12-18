import { lazy, memo, Suspense, useState } from 'react'
import type { CloverStatus } from '@nulib/clover'
import type { DefaultProps } from '@nulib/clover/templates'
import { TapestryElementComponentProps, useTapestryConfig } from '../..'
import { IiifItem as IiifItemDto } from 'tapestry-core/src/data-format/schemas/item'
import { ItemPlaceholder } from '../../item-placeholder'
import { ItemLoadingSpinner } from '../../item-loading-spinner'
import { getPrimaryThumbnail } from '../../../../view-model/utils'
import '@nulib/clover/styles.css'
import styles from './styles.module.css'

// Clover's Viewer with its Default template, loaded together so the template doesn't cost a
// second round trip after the viewer chunk arrives.
const CloverViewer = lazy(async () => {
  const [{ Viewer }, { Default }] = await Promise.all([
    import('@nulib/clover/viewer'),
    import('@nulib/clover/templates'),
  ])
  return {
    default: (props: DefaultProps) => <Viewer template={Default} {...props} />,
  }
})

// Every panel section except "search": some declared search services make Clover's
// content-search probe fail.
const PANEL_SECTIONS = [
  'about',
  'targets',
  'collection',
  'contents',
  'map',
  'transcript',
  'annotations',
] as const

export const IiifItemViewer = memo(({ id }: TapestryElementComponentProps) => {
  const { useStoreData } = useTapestryConfig()
  const dto = useStoreData(`items.${id}.dto`) as IiifItemDto
  const hasBeenActive = useStoreData(`items.${id}.hasBeenActive`)
  const [status, setStatus] = useState<CloverStatus>('idle')

  if (!hasBeenActive) {
    return (
      <div className={styles.root}>
        <ItemPlaceholder icon="image" thumbnailSrc={getPrimaryThumbnail(dto.thumbnail)}>
          Generating IIIF thumbnail…
        </ItemPlaceholder>
      </div>
    )
  }

  const loading = status === 'idle' || status === 'loading'

  return (
    <div className={styles.root} data-loading={loading || undefined}>
      <Suspense fallback={<ItemLoadingSpinner itemId={id} />}>
        <CloverViewer
          iiifContent={dto.source}
          onStatusChange={setStatus}
          fill
          header={false}
          download={false}
          defaultPanelOpen={false}
          panelSections={PANEL_SECTIONS}
          // Don't share one remembered panel width across every IIIF item via localStorage.
          storageKey={false}
          // Let a single-finger drag pan the image, as in Clover 3. The tapestry canvas
          // around it isn't a scrolling page.
          gestures={{ cooperative: false }}
        />
      </Suspense>
      {/* Clover's own loading mark (three dots) is hidden in favour of Tapestry's spinner. */}
      {loading && <ItemLoadingSpinner itemId={id} />}
    </div>
  )
})
