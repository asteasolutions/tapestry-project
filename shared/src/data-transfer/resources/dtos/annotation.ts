import { ItemAnnotationCommentThreadDto } from './comment-threads'
import { BaseResourceDto } from './common'
import { ItemDto } from './item'
import { PublicUserProfileDto } from './user'

export interface PdfRegionDto {
  page: number
  quadPoints: number[]
}

export interface AnnotationDto extends BaseResourceDto {
  isHighlight: boolean
  itemId: string
  authorId: string
  pdfRegions?: PdfRegionDto[] | null
  quote?: string | null
  item?: ItemDto | null
  author?: PublicUserProfileDto | null
  commentThread?: Omit<
    ItemAnnotationCommentThreadDto,
    'id' | 'contextId' | 'contextType' | 'createdAt' | 'updatedAt'
  > | null
}

type BaseAnnotationCreateDto = Omit<
  AnnotationDto,
  keyof BaseResourceDto | 'authorId' | 'author' | 'item' | 'commentThread' | 'pdfRegions' | 'quote'
> & {
  commentText?: string | null
}

export interface AnnotationCreateInTextDto extends BaseAnnotationCreateDto {
  annotationType: 'text'
  from: number
  to: number
}

export interface AnnotationCreateInPdfDto extends BaseAnnotationCreateDto {
  annotationType: 'pdf'
  pdfRegions: PdfRegionDto[]
  quote: string
}

export type AnnotationCreateDto = AnnotationCreateInTextDto | AnnotationCreateInPdfDto
