import { ItemAnnotationCommentThreadDto } from './comment-threads.js'
import { BaseResourceDto } from './common.js'
import { PublicUserProfileDto } from './user.js'

export interface BaseAnnotationDto extends BaseResourceDto {
  isHighlight: boolean
  itemId: string
  authorId: string
  startTime: number | null
  author?: PublicUserProfileDto | null
  commentThread?: Omit<
    ItemAnnotationCommentThreadDto,
    'id' | 'contextId' | 'contextType' | 'createdAt' | 'updatedAt'
  > | null
}
