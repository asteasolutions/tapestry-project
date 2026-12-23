import { getCopyName, IdMap, isHTTPURL, mapIds } from 'tapestry-core/src/utils.js'
import { JobTypeMap } from './index.js'
import { prisma, Tx } from '../db.js'
import { generateItemKey, s3Service, tapestryKey } from '../services/s3-service.js'
import { omit, sumBy, compact } from 'lodash-es'
import {
  actionMap,
  generateSlug,
  internalLinkMapper,
  TapestryImportService,
} from '../services/tapestry-import-service.js'
import { ACTION_ITEM_TYPES } from 'tapestry-core/src/data-format/schemas/item.js'
import { Prisma, TapestryCreateJob } from '../../prisma/generated/prisma/client.js'
import { TiptapEditorService } from 'tapestry-core/src/tiptap/tiptap-editor-service.js'
import { TEXT_ITEM_EXTENSIONS_MASK } from 'tapestry-core/src/tiptap/index.js'
import { AnnotationExtension } from 'tapestry-core/src/tiptap/annotation-extension.js'

export async function createTapestry({ tapestryCreateJobId }: JobTypeMap['create-tapestry']) {
  const job = await prisma.tapestryCreateJob.findFirstOrThrow({
    where: { id: tapestryCreateJobId },
  })
  if (job.type === 'fork') {
    await forkTapestry(job)
  }
  if (job.type === 'import') {
    await new TapestryImportService(job).import()
  }
}

async function forkTapestry(job: TapestryCreateJob) {
  const { parentId, userId, title, slug, description } = job
  const newKeys: string[] = []
  try {
    await prisma.tapestryCreateJob.update({ where: { id: job.id }, data: { status: 'processing' } })

    const tapestry = await prisma.tapestry.findUniqueOrThrow({
      where: { id: parentId! },
      include: {
        items: true,
        rels: true,
        groups: true,
      },
    })

    const total =
      (tapestry.thumbnail ? 1 : 0) +
      sumBy(tapestry.items, (i) => (i.source && !isHTTPURL(i.source) ? 1 : 0)) +
      1
    let progress = 0

    await prisma.$transaction(
      async (tx) => {
        const uploadObject = async (src: string, dest: string) => {
          await s3Service.copyObject(src, dest)
          newKeys.push(dest)
          ++progress
          await prisma.tapestryCreateJob.update({
            where: { id: job.id },
            data: { progress: progress / total },
          })
        }

        const newTapestryId = await cloneTapestry(tapestry, title, slug, description, userId, tx)

        const groupIdMap = await cloneGroups(tapestry.groups, newTapestryId, tx)

        if (tapestry.thumbnail) {
          const thumbnail = tapestryKey(newTapestryId, 'thumbnail.jpeg')
          await uploadObject(tapestry.thumbnail, thumbnail)
          await tx.tapestry.update({ where: { id: newTapestryId }, data: { thumbnail } })
        }

        for (const item of tapestry.items) {
          if (item.source !== null && !isHTTPURL(item.source)) {
            const newKey = generateItemKey(newTapestryId, item.source)
            await uploadObject(item.source, newKey)
            item.source = newKey
          }
        }

        const thumbnailIdMap = await cloneImageAssets(
          compact(tapestry.items.map((i) => i.thumbnailId)),
          tx,
        )

        const itemIdMap = await cloneItems(
          tapestry.items,
          newTapestryId,
          tx,
          groupIdMap,
          thumbnailIdMap,
        )

        await cloneRels(tapestry.rels, newTapestryId, tx, itemIdMap)

        await tx.tapestryCreateJob.update({
          where: { id: job.id },
          data: { status: 'complete', progress: 1, tapestryId: newTapestryId },
        })
        return newTapestryId
      },
      {
        timeout: 10 * 60 * 60 * 1000,
      },
    )
  } catch (error) {
    console.error(`Error while forking tapestry with id ${parentId} in job ${job.id}`, error)
    await prisma.tapestryCreateJob.update({
      where: { id: job.id },
      data: { status: 'failed', progress: 1 },
    })
    await Promise.all(newKeys.map((key) => s3Service.tryDeleteObject(key)))
  }
}

async function cloneTapestry(
  tapestry: Prisma.TapestryGetPayload<null>,
  title: string | null,
  slug: string | null,
  description: string | null,
  userId: string,
  tx: Tx,
): Promise<string> {
  const tapestryId = crypto.randomUUID()

  const newTitle = title ?? getCopyName(tapestry.title)

  const createInput: Prisma.TapestryCreateInput = {
    ...omit(
      tapestry,
      'items',
      'rels',
      'groups',
      'id',
      'slug',
      'createdAt',
      'updatedAt',
      'ownerId',
      'parentId',
      'visibility',
      // Featuring is an admin decision about the original tapestry, so forks are never featured
      'featured',
      'featuredAt',
      'galleryPosition',
    ),
    id: tapestryId,
    slug: slug || (await generateSlug(tx, userId, newTitle, tapestryId)),
    title: newTitle,
    description,
    owner: { connect: { id: userId } },
    parent: { connect: { id: tapestry.id } },
  }

  await tx.tapestry.create({ data: createInput })

  return tapestryId
}

async function cloneGroups(groups: Prisma.GroupGetPayload<null>[], newTapestryId: string, tx: Tx) {
  const newGroups = await tx.group.createManyAndReturn({
    data: groups.map((group) => ({
      ...omit(group, ['id', 'createdAt', 'updatedAt', 'tapestryId']),
      tapestryId: newTapestryId,
    })),
    select: { id: true },
  })

  return mapIds(groups, newGroups)
}

async function cloneImageAssets(imageAssetIds: string[], tx: Tx): Promise<IdMap<string>> {
  const newImageAssetIds = await tx.imageAsset.createManyAndReturn({
    data: imageAssetIds.map(() => ({})),
    select: { id: true },
  })

  const imageAssetIdMap = mapIds(
    imageAssetIds.map((id) => ({ id })),
    newImageAssetIds,
  )
  const currentRenditions = await tx.imageAssetRendition.findMany({
    where: { assetId: { in: imageAssetIds } },
  })
  await tx.imageAssetRendition.createMany({
    data: currentRenditions.map((rendition) => ({
      ...omit(rendition, ['id', 'createdAt', 'updatedAt', 'assetId']),
      assetId: imageAssetIdMap[rendition.assetId],
    })),
  })

  return imageAssetIdMap
}

async function cloneItems(
  items: Prisma.ItemGetPayload<null>[],
  newTapestryId: string,
  tx: Tx,
  groupIdMap: IdMap<string>,
  thumbnailIdMap: IdMap<string>,
): Promise<IdMap<string>> {
  const itemIdMap = mapIds(
    items,
    items.map(() => ({ id: crypto.randomUUID() })),
  )

  await tx.item.createMany({
    data: items.map((item) => ({
      ...omit(item, [
        'id',
        'createdAt',
        'updatedAt',
        'tapestryId',
        'groupId',
        'action',
        'actionType',
        'thumbnailId',
      ]),
      id: itemIdMap[item.id],
      ...((ACTION_ITEM_TYPES as string[]).includes(item.type)
        ? actionMap(itemIdMap, groupIdMap, item.action, item.actionType)
        : {}),
      groupId: groupIdMap[item.groupId ?? ''],
      tapestryId: newTapestryId,
      thumbnailId: thumbnailIdMap[item.thumbnailId ?? ''],
      text:
        item.type === 'text'
          ? new TiptapEditorService(item.text ?? '', TEXT_ITEM_EXTENSIONS_MASK)
              .unsetMark(AnnotationExtension.name)
              .updateLinks(internalLinkMapper(itemIdMap, groupIdMap))
              .toHTML()
          : item.text,
    })),
  })

  return itemIdMap
}

async function cloneRels(
  rels: Prisma.RelGetPayload<null>[],
  newTapestryId: string,
  tx: Tx,
  itemIdMap: IdMap<string>,
) {
  await tx.rel.createMany({
    data: rels.map((rel) => ({
      ...omit(rel, ['id', 'createdAt', 'updatedAt', 'tapestryId', 'fromItemId', 'toItemId']),
      tapestryId: newTapestryId,
      fromItemId: itemIdMap[rel.fromItemId]!,
      toItemId: itemIdMap[rel.toItemId]!,
    })),
  })
}
