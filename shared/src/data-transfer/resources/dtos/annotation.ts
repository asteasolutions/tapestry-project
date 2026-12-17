import { BaseAnnotationDto, PdfRegionDto } from './base-annotation'
import { BaseResourceDto } from './common'
import { ItemDto } from './item'

export interface AnnotationDto extends BaseAnnotationDto {
  item?: ItemDto | null
}

type BaseAnnotationCreateDto = Omit<
  AnnotationDto,
  | keyof BaseResourceDto
  | 'authorId'
  | 'author'
  | 'item'
  | 'commentThread'
  | 'startTime'
  | 'pdfRegions'
  | 'quote'
> & {
  commentText?: string | null
}

export interface AnnotationCreateInTextDto extends BaseAnnotationCreateDto {
  annotationType: 'text'
  from: number
  to: number
  quote?: string | null
}

export interface AnnotationCreateInMediaDto extends BaseAnnotationCreateDto {
  annotationType: 'media'
  startTime: number
}

export interface AnnotationCreateInPdfDto extends BaseAnnotationCreateDto {
  annotationType: 'pdf'
  pdfRegions: PdfRegionDto[]
  quote: string
}

export type AnnotationCreateDto =
  | AnnotationCreateInTextDto
  | AnnotationCreateInMediaDto
  | AnnotationCreateInPdfDto
