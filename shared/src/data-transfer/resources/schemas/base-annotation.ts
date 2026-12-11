import z from 'zod'
import { BaseResourceSchema } from './common.js'
import { PublicUserProfileSchema } from './user.js'
import { ItemAnnotationCommentThreadSchema } from './comment-threads.js'

export const PdfRegionSchema = z.object({
  page: z.number().int().positive(),
  // 8 numbers per line in PDF user space, in /QuadPoints order
  quadPoints: z
    .array(z.number())
    .min(8)
    .refine((points) => points.length % 8 === 0, 'Expected 8 numbers per quadrilateral'),
})

export const BaseAnnotationSchema = z.object({
  ...BaseResourceSchema.shape,
  isHighlight: z.boolean(),
  itemId: z.string(),
  startTime: z.number().int().nullable(),
  pdfRegions: z.array(PdfRegionSchema).nullish(),
  quote: z.string().nullish(),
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
