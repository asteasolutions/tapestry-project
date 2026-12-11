import { AnnotationDto } from './annotation.js'
import { BaseResourceDto } from './common.js'
import { RelDto } from './rel.js'
import { PublicUserProfileDto } from './user.js'

interface BaseCommentDto extends BaseResourceDto {
  text: string
  author?: PublicUserProfileDto | null
  authorId: string
  contextId: string
  tapestryId: string
  deletedAt?: Date | null
}

export interface ReplyDto extends BaseCommentDto {
  contextType: 'comment'
  parentComment?: CommentDto | null
}

// Only top-level comments can have replies, i.e. replies are a single level deep.
interface RepliableCommentDto extends BaseCommentDto {
  replies?: ReplyDto[] | null
}

export interface TapestryCommentDto extends RepliableCommentDto {
  contextType: 'tapestry'
}

export interface ItemCommentDto extends RepliableCommentDto {
  contextType: 'item'
}

export interface RelCommentDto extends RepliableCommentDto {
  contextType: 'rel'
  rel?: RelDto | null
}

export interface ItemAnnotationCommentDto extends RepliableCommentDto {
  contextType: 'itemAnnotation'
  itemAnnotation?: AnnotationDto | null
}

export type CommentDto =
  | TapestryCommentDto
  | ItemCommentDto
  | RelCommentDto
  | ReplyDto
  | ItemAnnotationCommentDto

type CommentCreateOmitProps = keyof BaseResourceDto | 'author' | 'authorId'

export type CommentCreateDto =
  | Omit<TapestryCommentDto, CommentCreateOmitProps | 'replies'>
  | Omit<ItemCommentDto, CommentCreateOmitProps | 'replies'>
  | Omit<RelCommentDto, CommentCreateOmitProps | 'rel' | 'replies'>
  | Omit<ReplyDto, CommentCreateOmitProps | 'parentComment'>
  | Omit<ItemAnnotationCommentDto, CommentCreateOmitProps | 'itemAnnotation' | 'replies'>

export interface CommentUpdateDto {
  text: BaseCommentDto['text']
}
