import z from 'zod'
import { BaseResourceSchema } from './common'
import { ItemSchema } from './item'
import { baseResourcePropsMask } from '../types'
import { PublicUserProfileSchema } from './user'
import { ItemAnnotationCommentThreadSchema } from './comment-threads'

export const PdfRegionSchema = z.object({
  page: z.number().int().positive(),
  // 8 numbers per line in PDF user space, in /QuadPoints order
  quadPoints: z
    .array(z.number())
    .min(8)
    .refine((points) => points.length % 8 === 0, 'Expected 8 numbers per quadrilateral'),
})

export const AnnotationSchema = z.object({
  ...BaseResourceSchema.shape,
  isHighlight: z.boolean(),
  itemId: z.string(),
  pdfRegions: z.array(PdfRegionSchema).nullish(),
  quote: z.string().nullish(),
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

const BaseAnnotationCreateSchema = AnnotationSchema.omit({
  ...baseResourcePropsMask,
  authorId: true,
  author: true,
  item: true,
  commentThread: true,
  pdfRegions: true,
  quote: true,
}).extend({
  commentText: z.string().nullish(),
})

export const AnnotationCreateInTextSchema = BaseAnnotationCreateSchema.extend({
  annotationType: z.literal('text'),
  from: z.number(),
  to: z.number(),
})

export const AnnotationCreateInPdfSchema = BaseAnnotationCreateSchema.extend({
  annotationType: z.literal('pdf'),
  pdfRegions: z.array(PdfRegionSchema).min(1),
  quote: z.string().max(50),
})

export const AnnotationCreateSchema = z.discriminatedUnion('annotationType', [
  AnnotationCreateInTextSchema,
  AnnotationCreateInPdfSchema,
])
