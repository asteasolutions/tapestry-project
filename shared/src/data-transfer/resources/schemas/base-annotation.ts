import z from 'zod'
import { BaseResourceSchema } from './common.js'
import { PublicUserProfileSchema } from './user.js'
import { ItemAnnotationCommentThreadSchema } from './comment-threads.js'

export const BaseAnnotationSchema = z.object({
  ...BaseResourceSchema.shape,
  isHighlight: z.boolean(),
  itemId: z.string(),
  startTime: z.number().int().nullable(),
  authorId: z.string(),
  author: PublicUserProfileSchema.nullish(),
  commentThread: ItemAnnotationCommentThreadSchema.omit({
    id: true,
    contextId: true,
    contextType: true,
    createdAt: true,
    updatedAt: true,
  }).nullish(),
})
