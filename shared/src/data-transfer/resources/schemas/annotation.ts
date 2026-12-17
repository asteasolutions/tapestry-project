import z from 'zod'
import { ItemSchema } from './item'
import { baseResourcePropsMask } from '../types'
import { BaseAnnotationSchema, PdfRegionSchema } from './base-annotation'

export const AnnotationSchema = BaseAnnotationSchema.extend({
  item: ItemSchema.nullish(),
})

const BaseAnnotationCreateSchema = AnnotationSchema.omit({
  ...baseResourcePropsMask,
  authorId: true,
  author: true,
  item: true,
  commentThread: true,
  startTime: true,
  pdfRegions: true,
  quote: true,
}).extend({
  commentText: z.string().nullish(),
})

export const AnnotationCreateInTextSchema = BaseAnnotationCreateSchema.extend({
  annotationType: z.literal('text'),
  from: z.number(),
  to: z.number(),
  quote: z.string().nullish(),
})

export const AnnotationCreateInMediaSchema = BaseAnnotationCreateSchema.extend({
  annotationType: z.literal('media'),
  startTime: z.number().int().nonnegative(),
})

export const AnnotationCreateInPdfSchema = BaseAnnotationCreateSchema.extend({
  annotationType: z.literal('pdf'),
  pdfRegions: z.array(PdfRegionSchema).min(1),
  quote: z.string().max(50),
})

export const AnnotationCreateSchema = z.discriminatedUnion('annotationType', [
  AnnotationCreateInTextSchema,
  AnnotationCreateInMediaSchema,
  AnnotationCreateInPdfSchema,
])
