import { Resources } from 'tapestry-shared/src/data-transfer/resources/index.js'
import { ensureTransaction, prisma, Tx } from '../db.js'
import { RequestContext, RESTResourceImpl } from './base-resource.js'
import { itemDtoToDb } from '../transformers/item.js'
import { canEditTapestry, canListTapestryElements, canViewTapestry } from './tapestries.js'
import { scheduleTapestryThumbnailGeneration } from '../tasks/utils.js'
import { parseIncludes, parseListFilter } from './utils.js'
import { serialize } from '../transformers/index.js'
import { BadRequestError } from '../errors/index.js'
import { destroyPresentationSteps } from './presentation-steps.js'
import {
  ItemCreateDto,
  ItemDto,
  ItemUpdateDto,
  MediaItemUpdateDto,
  ThumbnailUpdate,
} from 'tapestry-shared/src/data-transfer/resources/dtos/item.js'
import { ReadParamsDto } from 'tapestry-shared/src/data-transfer/resources/dtos/common.js'
import { determineImageFormat, ensureArray, OneOrMore } from 'tapestry-core/src/utils.js'
import { socketIdFromRequest, socketServer } from '../socket/index.js'
import { compact, get, groupBy, isEmpty, omit } from 'lodash-es'
import { findWebSourceParser } from 'tapestry-core/src/web-sources/index.js'
import { MEDIA_ITEM_TYPES } from 'tapestry-core/src/data-format/schemas/item.js'
import { extractInternallyHostedS3Key } from '../services/s3-service.js'
import { Path, WithOptional } from 'tapestry-core/src/type-utils.js'
import { queue } from '../tasks/index.js'
import { Item, Prisma } from '../../prisma/generated/prisma/client.js'
import { includeCommentThreads } from './annotations.js'
import {
  removeDeletedHTMLAnnotations,
  restoreHTMLAnnotations,
} from 'tapestry-core/src/tiptap/tiptap-editor-service.js'

type ItemWithRequiredAssets = Prisma.ItemGetPayload<{
  include: { thumbnail: { include: { renditions: true } } }
}>

type ItemWithAssets = WithOptional<ItemWithRequiredAssets, 'thumbnail'>

function isChanging(patch: ItemUpdateDto | undefined, ...keys: Path<ItemUpdateDto>[]): boolean {
  return keys.some((key) => get(patch, key) !== undefined)
}

function parseItemIncludes(include: ReadParamsDto['include']) {
  return parseIncludes('Item', ['thumbnail.renditions', ...(include ?? [])])
}

async function processItemAnnotations(items: ItemDto[], include: ReadParamsDto['include']) {
  if (include?.includes('annotations.commentThread')) {
    await includeCommentThreads(items.flatMap((item) => item.annotations ?? []))
  }
  return items
}

function shouldProcessItemThumbnail(item: ItemWithAssets, patch?: ItemUpdateDto) {
  if (item.scheduledThumbnailProcessing) {
    return false
  }
  // If an item has just been created or its thumbnail is updated by the user, we should process it -
  // either create a new thumbnail, or transcode the one the user has uploaded.
  if (!patch || patch.thumbnail) return true

  // If the item doesn't have a thumbnail or its size or source is being changed, schedule thumbnail creation.
  if (isEmpty(item.thumbnail) || isChanging(patch, 'size.width', 'size.height', 'source'))
    return true

  // Otherwise, re-generate the thumbnail only if the current patch is changing properties that
  // affect the visual appearance of the item.
  if (item.type === 'pdf') return isChanging(patch, 'defaultPage')
  if (item.type === 'video') return isChanging(patch, 'startTime')
  if (item.type === 'webpage') return isChanging(patch, 'webpageType')
  if (item.type === 'text' || item.type === 'actionButton') {
    return isChanging(patch, 'backgroundColor', 'text')
  }

  return false
}

export async function canViewItem(
  userId: string | null,
  itemOrId: Prisma.ItemGetPayload<{ include: { tapestry: true } }> | string,
) {
  const item =
    typeof itemOrId === 'string'
      ? await prisma.item.findUniqueOrThrow({
          where: { id: itemOrId },
          include: { tapestry: true },
        })
      : itemOrId

  return canViewTapestry(userId, item.tapestry)
}

export async function canEditItem(
  userId: string | null,
  itemOrId: Prisma.ItemGetPayload<{ include: { tapestry: true } }> | string,
) {
  const item =
    typeof itemOrId === 'string'
      ? await prisma.item.findUniqueOrThrow({
          where: { id: itemOrId },
          include: { tapestry: true },
        })
      : itemOrId

  return canEditTapestry(userId, item.tapestry)
}

async function resolveWebSource(item: ItemCreateDto | ItemUpdateDto, current?: Item) {
  if (item.type !== 'webpage' || !item.source || item.skipSourceResolution) return

  const webSourceParser = await findWebSourceParser(item.source)

  item.source = webSourceParser.construct(webSourceParser.parse(item.source))
  const knownType = item.webpageType ?? current?.webpageType
  item.webpageType =
    webSourceParser.webpageType === 'googleDrive' && knownType?.startsWith('googleDrive')
      ? knownType
      : webSourceParser.webpageType
}

async function scheduleConvertToPdf(item: ItemWithAssets) {
  await queue.add(
    'convert-to-pdf',
    { itemId: item.id },
    {
      removeOnComplete: true,
      removeOnFail: true,
      jobId: item.id,
    },
  )
}

async function processCustomThumbnailUpdate(
  item: Item,
  thumbnailUpdate: ThumbnailUpdate,
  tx?: Tx,
  include?: Prisma.ItemInclude | null,
) {
  if (thumbnailUpdate.thumbnail === undefined) return

  return await ensureTransaction(tx, async (tx) => {
    if (item.thumbnailId) {
      await tx.imageAsset.delete({ where: { id: item.thumbnailId } })
    }

    if (!thumbnailUpdate.thumbnail) return

    const { source: url, size } = thumbnailUpdate.thumbnail
    const source = extractInternallyHostedS3Key(url) ?? url
    return await tx.item.update({
      where: { id: item.id },
      data: {
        thumbnail: {
          create: {
            renditions: {
              create: {
                source,
                format: determineImageFormat(source),
                isPrimary: true,
                isAutoGenerated: false,
                width: size.width,
                height: size.height,
              },
            },
          },
        },
      },
      include,
    })
  })
}

function isMediaItemUpdate(update: ItemUpdateDto): update is MediaItemUpdateDto {
  return MEDIA_ITEM_TYPES.includes(update.type)
}

export async function createItems(
  item: ItemCreateDto,
  context?: RequestContext<true>,
  query?: ReadParamsDto,
  tx?: Tx,
): Promise<ItemDto>
export async function createItems(
  items: ItemCreateDto[],
  context?: RequestContext<true>,
  query?: ReadParamsDto,
  tx?: Tx,
): Promise<ItemDto[]>
export async function createItems(
  items: OneOrMore<ItemCreateDto>,
  context?: RequestContext<true>,
  query?: ReadParamsDto,
  tx?: Tx,
) {
  // In case the method is called with an array with a single item, we still want to return an array.
  const shouldReturnSingleRecord = !Array.isArray(items)

  items = ensureArray(items)
  await Promise.all(items.map((item) => resolveWebSource(item)))
  const itemData = items.map((item) =>
    itemDtoToDb(omit(item, 'thumbnail'), ['createdAt', 'updatedAt']),
  )
  const dtos = await ensureTransaction(tx, async (tx) => {
    const include = parseItemIncludes(query?.include)
    const dbItems = await tx.item.createManyAndReturn({ data: itemData, include })

    for (const [index, dbItem] of dbItems.entries()) {
      const { thumbnail } = items[index]
      if (!thumbnail) continue

      dbItems[index] = (await processCustomThumbnailUpdate(dbItem, { thumbnail }, tx, include))!
    }

    const itemIds = dbItems
      .filter((dbItem) => shouldProcessItemThumbnail(dbItem))
      .map(({ id }) => id)
    await tx.item.updateMany({
      where: { id: { in: itemIds } },
      data: { scheduledThumbnailProcessing: 'derive' },
    })

    return serialize('Item', dbItems)
  })

  for (const id of new Set(dtos.map((d) => d.tapestryId))) {
    await scheduleTapestryThumbnailGeneration(id)
    socketServer.notifyTapestryUpdate(
      id,
      context ? socketIdFromRequest(context.rawRequest) : undefined,
    )
  }
  return shouldReturnSingleRecord ? dtos[0] : dtos
}

export async function updateItems(
  updates: Record<string, ItemUpdateDto>,
  context: RequestContext<true>,
  query?: ReadParamsDto,
  tx?: Tx,
) {
  const updatedTapestries = new Set<string>()
  const items = await ensureTransaction(tx, (tx) =>
    Promise.all(
      Object.entries(updates).map(async ([id, update]) => {
        const dbItem = await tx.item.findUniqueOrThrow({ where: { id } })

        if (dbItem.type !== update.type) {
          if (dbItem.type === 'webpage' && update.type === 'pdf') {
            await scheduleConvertToPdf(dbItem)
            return serialize('Item', dbItem)
          }
          throw new BadRequestError('This item type coversion is not supported')
        }

        if (isMediaItemUpdate(update) && update.source && dbItem.source !== update.source) {
          await resolveWebSource(update, dbItem)
        }

        await processCustomThumbnailUpdate(dbItem, { thumbnail: update.thumbnail }, tx)

        // Annotations are part of the text, so a client which hasn't received the latest ones would
        // delete them, or bring back deleted ones, when saving its own version of the text
        if (update.type === 'text' && update.text && dbItem.text) {
          const annotations = await tx.itemAnnotation.findMany({
            where: { itemId: id },
            select: { id: true },
          })
          update.text = removeDeletedHTMLAnnotations(
            restoreHTMLAnnotations(update.text, dbItem.text),
            annotations.map((a) => a.id),
          )
        }

        const patch = itemDtoToDb(omit(update, 'thumbnail'), ['id', 'createdAt', 'updatedAt'])
        let updatedDbItem = (await tx.item.update({
          where: { id },
          data: patch,
          include: parseItemIncludes(query?.include),
        })) as ItemWithAssets

        // Even though the item thumbnail processing job schedules a follow up job
        // for generating a tapestry thumbnail we want to schedule a tapestry thumbnail
        // in the cases where for example we move an item (then the item's thumbnail is not regenerated)
        if (shouldProcessItemThumbnail(updatedDbItem, update)) {
          if (updatedDbItem.thumbnail?.renditions.every((r) => r.isAutoGenerated)) {
            await tx.imageAsset.delete({ where: { id: updatedDbItem.thumbnail.id } })
          }
          updatedDbItem = await tx.item.update({
            where: { id },
            data: { scheduledThumbnailProcessing: 'recreate' },
            include: parseItemIncludes(query?.include),
          })
        }

        updatedTapestries.add(updatedDbItem.tapestryId)

        return serialize('Item', updatedDbItem)
      }),
    ),
  )

  for (const tapestryId of updatedTapestries) {
    await scheduleTapestryThumbnailGeneration(tapestryId)
    socketServer.notifyTapestryUpdate(tapestryId, socketIdFromRequest(context.rawRequest))
  }

  return items
}

export async function destroyItems(ids: OneOrMore<string>, context: RequestContext<true>, tx?: Tx) {
  return ensureTransaction(tx, async (tx) => {
    ids = ensureArray(ids)
    const presentationSteps = await tx.presentationStep.findMany({ where: { itemId: { in: ids } } })
    await destroyPresentationSteps(
      presentationSteps.map((step) => step.id),
      context,
      tx,
    )

    const items = await tx.item.findMany({
      where: { id: { in: ids } },
      select: { tapestryId: true, id: true, thumbnailId: true },
    })
    const itemsByTapestry = groupBy(items, (i) => i.tapestryId)

    const payload = await tx.item.deleteMany({ where: { id: { in: ids } } })

    const imageAssetIds = compact(items.map((item) => item.thumbnailId))
    if (imageAssetIds.length > 0) {
      await tx.imageAsset.deleteMany({ where: { id: { in: imageAssetIds } } })
    }

    for (const [tapestryId, tapestryItems] of Object.entries(itemsByTapestry)) {
      void scheduleTapestryThumbnailGeneration(tapestryId)
      socketServer.notifyTapestryElementsRemoved(
        {
          ids: tapestryItems.map((r) => r.id),
          modelType: 'items',
          tapestryId,
        },
        socketIdFromRequest(context.rawRequest),
      )
    }

    return payload
  })
}

export const items: RESTResourceImpl<Resources['items'], never> = {
  accessPolicy: {
    canCreate: ({ body: { tapestryId } }, { userId }) => canEditTapestry(userId, tapestryId),
    canRead: ({ pathParams: { id } }, { userId }) => canViewItem(userId, id),
    canUpdate: ({ pathParams: { id } }, { userId }) => canEditItem(userId, id),
    canDestroy: ({ pathParams: { id } }, { userId }) => canEditItem(userId, id),
    canList: ({ query: { filter } }, { userId }) => canListTapestryElements(filter, userId),
  },

  handlers: {
    create: async ({ body, query }, context) => createItems(body, context, query),

    read: async ({ pathParams: { id }, query }) => {
      const dbItem = await prisma.item.findUniqueOrThrow({
        where: { id },
        include: parseItemIncludes(query.include),
      })

      const [item] = await processItemAnnotations([await serialize('Item', dbItem)], query.include)
      return item
    },

    update: async ({ pathParams: { id }, body, query }, context) =>
      (await updateItems({ [id]: body }, context, query))[0],

    destroy: async ({ pathParams: { id } }, context) => {
      await destroyItems(id, context)
    },

    list: async ({ query }) => {
      const filter = parseListFilter<Prisma.ItemWhereInput>(query)
      const where = filter.where
      const total = await prisma.item.count({ where })
      const items = await prisma.item.findMany({
        where,
        include: parseItemIncludes(query.include),
        orderBy: filter.orderBy,
        skip: filter.skip,
        take: filter.limit,
      })
      return {
        data: await processItemAnnotations(await serialize('Item', items), query.include),
        total,
        skip: filter.skip,
      }
    },
  },
}
