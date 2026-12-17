import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { PdfRegionDto } from 'tapestry-shared/src/data-transfer/resources/dtos/base-annotation'
import { Prisma } from '../../prisma/generated/prisma/client'

//eslint-disable-next-line @typescript-eslint/require-await
export async function itemAnnotationDbToDto(
  dbAnnotation: Prisma.ItemAnnotationGetPayload<null>,
): Promise<AnnotationDto> {
  return {
    id: dbAnnotation.id,
    createdAt: dbAnnotation.createdAt,
    updatedAt: dbAnnotation.updatedAt,
    isHighlight: dbAnnotation.isHighlight,
    itemId: dbAnnotation.itemId,
    authorId: dbAnnotation.authorId,
    startTime: dbAnnotation.startTime,
    pdfRegions: dbAnnotation.pdfRegions as PdfRegionDto[] | null,
    quote: dbAnnotation.quote,
  }
}
