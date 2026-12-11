import z from 'zod'
import { ItemSchema } from './item'
import { baseResourcePropsMask } from '../types'
import { BaseAnnotationSchema } from './base-annotation'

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
