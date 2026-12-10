import { BaseAnnotationDto } from './base-annotation'
import { BaseResourceDto } from './common'
import { ItemDto } from './item'

export interface AnnotationDto extends BaseAnnotationDto {
  item?: ItemDto | null
}

type BaseAnnotationCreateDto = Omit<
  AnnotationDto,
  keyof BaseResourceDto | 'authorId' | 'author' | 'item' | 'commentThread' | 'startTime'
> & {
  commentText?: string | null
}

export interface AnnotationCreateInTextDto extends BaseAnnotationCreateDto {
  annotationType: 'text'
  from: number
  to: number
}

export interface AnnotationCreateInMediaDto extends BaseAnnotationCreateDto {
  annotationType: 'media'
  startTime: number
}

export type AnnotationCreateDto = AnnotationCreateInTextDto | AnnotationCreateInMediaDto
