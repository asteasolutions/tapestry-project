import z from 'zod'
import { BaseResourceSchema } from './common'
import { ItemSchema } from './item'
import { baseResourcePropsMask } from '../types'
import { PublicUserProfileSchema } from './user'
import { ItemAnnotationCommentThreadSchema } from './comment-threads'

export const AnnotationSchema = z.object({
  ...BaseResourceSchema.shape,
  isHighlight: z.boolean(),
  itemId: z.string(),
  startTime: z.number().int().nullable(),
  authorId: z.string(),
  item: ItemSchema.nullish(),
  author: PublicUserProfileSchema.nullish(),
  commentThread: ItemAnnotationCommentThreadSchema.omit({
    id: true,
    contextId: true,
    contextType: true,
    createdAt: true,
    updatedAt: true,
  }).nullish(),
})

export const ItemWithAnnotationsSchema = ItemSchema.and(
  z.object({ itemAnnotations: AnnotationSchema.array().nullish() }),
)

const BaseAnnotationCreateSchema = AnnotationSchema.omit({
  ...baseResourcePropsMask,
  authorId: true,
  author: true,
  item: true,
  commentThread: true,
  startTime: true,
}).extend({
  commentText: z.string().nullish(),
})

export const AnnotationCreateInTextSchema = BaseAnnotationCreateSchema.extend({
  annotationType: z.literal('text'),
  from: z.number(),
  to: z.number(),
})

export const AnnotationCreateInMediaSchema = BaseAnnotationCreateSchema.extend({
  annotationType: z.literal('media'),
  startTime: z.number().int().nonnegative(),
})

export const AnnotationCreateSchema = z.discriminatedUnion('annotationType', [
  AnnotationCreateInTextSchema,
  AnnotationCreateInMediaSchema,
])
