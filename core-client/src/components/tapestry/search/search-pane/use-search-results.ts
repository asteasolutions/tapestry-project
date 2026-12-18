import { startCase } from 'lodash-es'
import { useMemo } from 'react'
import { Item, ItemType, WebpageType } from 'tapestry-core/src/data-format/schemas/item'
import { WEBPAGE_TYPE_LABELS } from 'tapestry-core/src/web-sources'
import { nthIndexOf } from 'tapestry-core/src/lib/string'
import { idMapToArray, isMediaItem } from 'tapestry-core/src/utils'
import { Tab } from '.'
import { useTapestryConfig } from '../..'
import { usePropRef } from '../../../../../src/components/lib/hooks/use-prop-ref'
import { IconName } from '../../../../../src/components/lib/icon/index'
import { getPrimaryThumbnail } from '../../../../view-model/utils'
import { SearchResultProps } from './search-result'

const itemIcons: Record<ItemType, IconName> = {
  text: 'text_fields',
  actionButton: 'dashboard_customize',
  audio: 'volume_up',
  book: 'menu_book',
  image: 'image',
  iiif: 'pinch_zoom_in',
  pdf: 'description',
  video: 'videocam',
  webpage: 'web',
}

const itemTypeSynonyms: Partial<Record<ItemType, string[]>> = {
  pdf: ['document', 'paper'],
  audio: ['sound', 'wav', 'mp3', 'music', 'song', 'voice'],
  book: ['epub', 'ebook'],
  video: ['clip', 'movie', 'film', 'recording'],
  image: ['photo', 'picture', 'jpeg', 'png', 'drawing', 'illustration', 'screenshot'],
  webpage: ['html', 'page', 'site', 'website'],
}

const WEBPAGE_MEDIA_TYPES: Partial<Record<WebpageType, ItemType>> = {
  youtube: 'video',
  vimeo: 'video',
  iaVideo: 'video',
  iaAudio: 'audio',
  googleDriveVideo: 'video',
  googleDriveAudio: 'audio',
  googleDriveImage: 'image',
  googleDrivePdf: 'pdf',
  googleDriveBook: 'book',
}

function mediaType(dto: Item) {
  return (dto.type === 'webpage' && dto.webpageType && WEBPAGE_MEDIA_TYPES[dto.webpageType]) || null
}

const PARSER = new DOMParser()

function toPlainText(text: string) {
  return PARSER.parseFromString(text, 'text/html').body.textContent.replaceAll(/\s+/g, ' ')
}

function textPreview(query: string, text: string, matchStart: number) {
  const len = query.length
  const matchEnd = matchStart + len

  const startIndex = nthIndexOf(text, ' ', 4, matchStart - 1, true)
  const endIndex = nthIndexOf(text, ' ', 4, matchEnd)

  return `“${startIndex > 0 ? '…' : ''}${text.slice(startIndex, endIndex + 1).trim()}${endIndex < text.length - 1 ? '…' : ''}”`
}

function typeLabel(dto: Item) {
  return dto.type === 'webpage' && dto.webpageType
    ? WEBPAGE_TYPE_LABELS[dto.webpageType]
    : startCase(dto.type)
}

function getMatchDescription(dto: Item, search: string) {
  const query = search.toLowerCase()
  const label = typeLabel(dto)

  if (query === '') {
    return label
  }

  const mediaItem = isMediaItem(dto)

  if (!mediaItem) {
    const textContent = toPlainText(dto.text)
    const index = textContent.toLowerCase().indexOf(query)
    if (index !== -1) {
      return textPreview(query, textContent, index)
    }
  }
  if (dto.title?.toLowerCase().includes(query)) {
    return label
  }

  const matchesType = [dto.type, mediaType(dto)].some(
    (type) =>
      type &&
      (type.startsWith(query) ||
        itemTypeSynonyms[type]?.some((synonym) => synonym.startsWith(query))),
  )

  const matchesWebpageLabel =
    dto.type === 'webpage' &&
    !!dto.webpageType &&
    WEBPAGE_TYPE_LABELS[dto.webpageType].toLowerCase().includes(query)

  if (matchesType || matchesWebpageLabel) {
    return label
  }
  if (dto.notes) {
    const notes = dto.notes.replaceAll(/\s+/g, ' ')
    const index = notes.toLowerCase().indexOf(query)
    if (index !== -1) {
      return textPreview(query, notes, index)
    }
  }
  if (mediaItem && dto.source.toLowerCase().includes(query)) {
    return dto.source
  }
}

export function useSearchResults(
  search: string,
  onClick: (id: string) => unknown,
): Record<Tab, SearchResultProps[]> {
  const { useStoreData } = useTapestryConfig()
  const storeItems = useStoreData('items')
  const onClickRef = usePropRef(onClick)

  return useMemo(() => {
    return idMapToArray(storeItems).reduce<Record<Tab, SearchResultProps[]>>(
      (acc, { dto }) => {
        const type: Exclude<Tab, 'all'> = isMediaItem(dto) ? 'items' : 'text'
        const description = getMatchDescription(dto, search)

        if (description) {
          const result: SearchResultProps = {
            id: dto.id,
            icon: itemIcons[mediaType(dto) ?? dto.type],
            thumbnail: getPrimaryThumbnail(dto) ?? (dto.type === 'image' ? dto.source : undefined),
            title: dto.title || undefined,
            description,
            query: search,
            onClick: onClickRef.current,
          }
          acc.all.push(result)
          acc[type].push(result)
        }
        return acc
      },
      { all: [], items: [], text: [] },
    )
  }, [search, storeItems, onClickRef])
}
