import { ItemAnnotationCommentThreadDto } from './comment-threads'
import { BaseResourceDto } from './common'
import { ItemDto } from './item'
import { PublicUserProfileDto } from './user'

export interface AnnotationDto extends BaseResourceDto {
  isHighlight: boolean
  itemId: string
  authorId: string
  startTime: number | null
  item?: ItemDto | null
  author?: PublicUserProfileDto | null
  commentThread?: Omit<
    ItemAnnotationCommentThreadDto,
    'id' | 'contextId' | 'contextType' | 'createdAt' | 'updatedAt'
  > | null
}

export type ItemWithAnnotationsDto = ItemDto & {
  itemAnnotations?: AnnotationDto[] | null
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
