import z from 'zod'
import { BaseResourceSchema } from './common.js'
import { baseResourcePropsMask } from '../types.js'
import { PublicUserProfileSchema } from './user.js'
import { TapestrySchema } from './tapestry.js'
import { ItemSchema } from './item.js'
import { RelSchema } from './rel.js'

const BaseCommentSchema = BaseResourceSchema.extend({
  text: z.string(),
  author: PublicUserProfileSchema.nullish(),
  authorId: z.string(),
  contextId: z.string(),
  tapestryId: z.string(),
  tapestry: TapestrySchema.nullish(),
  deletedAt: z.coerce.date<Date>().nullish(),
})

export const ReplySchema = BaseCommentSchema.extend({
  contextType: z.literal('comment'),
})

// Only top-level comments can have replies, i.e. replies are a single level deep.
const RepliableCommentSchema = BaseCommentSchema.extend({
  replies: ReplySchema.array().nullish(),
})

export const TapestryCommentSchema = RepliableCommentSchema.extend({
  contextType: z.literal('tapestry'),
})

export const ItemCommentSchema = RepliableCommentSchema.extend({
  contextType: z.literal('item'),
  item: ItemSchema.nullish(),
})

export const RelCommentSchema = RepliableCommentSchema.extend({
  contextType: z.literal('rel'),
  rel: RelSchema.nullish(),
})

export const ItemAnnotationCommentSchema = RepliableCommentSchema.extend({
  contextType: z.literal('itemAnnotation'),
})

export const CommentSchema = z.discriminatedUnion('contextType', [
  TapestryCommentSchema,
  ItemCommentSchema,
  RelCommentSchema,
  ReplySchema,
  ItemAnnotationCommentSchema,
])

const commentCreateOmitPropsMask = {
  ...baseResourcePropsMask,
  author: true,
  authorId: true,
} as const

export const CommentCreateSchema = z.discriminatedUnion('contextType', [
  TapestryCommentSchema.omit({ ...commentCreateOmitPropsMask, tapestry: true, replies: true }),
  ItemCommentSchema.omit({ ...commentCreateOmitPropsMask, item: true, replies: true }),
  RelCommentSchema.omit({ ...commentCreateOmitPropsMask, rel: true, replies: true }),
  ReplySchema.omit(commentCreateOmitPropsMask),
  ItemAnnotationCommentSchema.omit({ ...commentCreateOmitPropsMask, replies: true }),
])

export const CommentUpdateSchema = z.object({
  text: BaseCommentSchema.shape.text,
})
