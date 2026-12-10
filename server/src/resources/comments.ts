import { Resources } from 'tapestry-shared/src/data-transfer/resources/index.js'
import { prisma } from '../db.js'
import { RESTResourceImpl } from './base-resource.js'
import { canListTapestryElements, canViewTapestry, ownsTapestry } from './tapestries.js'
import { parseIncludes, parseListFilter } from './utils.js'
import { serialize } from '../transformers/index.js'
import { commentDtoToDb } from '../transformers/comment.js'
import { BadRequestError } from '../errors/index.js'
import { Prisma } from '../../prisma/generated/prisma/client.js'
import { partition } from 'lodash-es'
import { CommentCreateDto } from 'tapestry-shared/src/data-transfer/resources/dtos/comment.js'

// Replies are always loaded with their authors, oldest first. Deleted replies are omitted, since unlike
// top-level comments, they don't need to be kept as placeholders.
function parseCommentIncludes(include: string[] | null | undefined) {
  const [replyIncludes, otherIncludes] = partition(include, (i) => i === 'replies')
  const includes = parseIncludes('Comment', otherIncludes)
  if (replyIncludes.length === 0) return includes

  return {
    ...includes,
    replies: {
      where: { deletedAt: null },
      orderBy: { createdAt: 'asc' },
      include: { author: true },
    },
  } satisfies Prisma.CommentInclude
}

async function validateReply(body: CommentCreateDto) {
  if (body.contextType !== 'comment') return

  const parent = await prisma.comment.findUnique({ where: { id: body.contextId } })
  // Replies can only be added to live top-level comments in the same tapestry
  const isValidParent =
    parent?.tapestryId === body.tapestryId && parent.contextType !== 'comment' && !parent.deletedAt
  if (!isValidParent) {
    throw new BadRequestError('Invalid parent comment')
  }
}

async function canViewComment(userId: string | null, commentId: string) {
  const comment = await prisma.comment.findUniqueOrThrow({
    where: { id: commentId },
  })
  return canViewTapestry(userId, comment.tapestryId)
}

async function canEditComment(userId: string | null, commentId: string) {
  const comment = await prisma.comment.findUniqueOrThrow({ where: { id: commentId } })
  return !comment.deletedAt && userId === comment.authorId
}

async function canDeleteComment(userId: string | null, commentId: string) {
  const comment = await prisma.comment.findUniqueOrThrow({ where: { id: commentId } })
  return (
    !comment.deletedAt &&
    (userId === comment.authorId || (await ownsTapestry(userId, comment.tapestryId)))
  )
}

export const comments: RESTResourceImpl<Resources['comments'], never> = {
  accessPolicy: {
    canCreate: ({ body }, { userId }) => canViewTapestry(userId, body.tapestryId),
    canRead: ({ pathParams: { id } }, { userId }) => canViewComment(userId, id),
    canUpdate: ({ pathParams: { id } }, { userId }) => canEditComment(userId, id),
    canDestroy: ({ pathParams: { id } }, { userId }) => canDeleteComment(userId, id),
    canList: ({ query: { filter } }, { userId }) => canListTapestryElements(filter, userId),
  },

  handlers: {
    create: async ({ body, query }, { userId }) => {
      if (body.contextType === 'tapestry' && body.contextId !== body.tapestryId) {
        throw new BadRequestError()
      }
      await validateReply(body)

      const createData = {
        ...commentDtoToDb(body, ['id', 'createdAt', 'updatedAt', 'authorId']),
        authorId: userId,
      }

      if (body.contextType === 'itemAnnotation') {
        const annotation = await prisma.itemAnnotation.findUniqueOrThrow({
          where: { id: body.contextId },
          select: { itemId: true },
        })
        createData.itemId = annotation.itemId
      }

      const dbComment = await prisma.comment.create({
        data: createData,
        include: parseCommentIncludes(query.include),
      })

      return serialize('Comment', dbComment)
    },

    read: async ({ pathParams: { id }, query }) => {
      const dbComment = await prisma.comment.findUniqueOrThrow({
        where: { id },
        include: parseCommentIncludes(query.include),
      })
      return serialize('Comment', dbComment)
    },

    update: async ({ pathParams: { id }, body, query }) => {
      const dbComment = await prisma.comment.update({
        where: { id },
        data: body,
        include: parseCommentIncludes(query.include),
      })

      return serialize('Comment', dbComment)
    },

    destroy: async ({ pathParams: { id } }) => {
      await prisma.comment.update({ where: { id }, data: { deletedAt: new Date(), text: '' } })
    },

    list: async ({ query }) => {
      const filter = parseListFilter<Prisma.CommentWhereInput>(query)
      const where = filter.where
      const total = await prisma.comment.count({ where })
      const comments = await prisma.comment.findMany({
        where,
        include: parseCommentIncludes(query.include),
        orderBy: filter.orderBy,
        skip: filter.skip,
        take: filter.limit,
      })
      return {
        data: await serialize('Comment', comments),
        total,
        skip: filter.skip,
      }
    },
  },
}
