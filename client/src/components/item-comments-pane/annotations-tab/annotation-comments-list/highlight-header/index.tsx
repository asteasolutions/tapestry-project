import clsx from 'clsx'
import { intlFormat } from 'date-fns'
import styles from './styles.module.css'
import { typographyClassName } from 'tapestry-core-client/src/theme/index'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import { Avatar } from '../../../../avatar'
import { fullName } from '../../../../../model/data/utils'
import { HighlightQuote } from '../../../highlight-quote'

interface HighlightHeaderProps {
  annotation: AnnotationDto
  text: string
}

export function HighlightHeader({ annotation: { author, createdAt }, text }: HighlightHeaderProps) {
  return (
    <div className={styles.root}>
      <div className={clsx(styles.meta, typographyClassName('bodyXs'))}>
        {author && (
          <>
            <Avatar size="small" user={author} />
            <span className={styles.author}>{fullName(author)}</span>
          </>
        )}
        <span className={styles.date}>
          {intlFormat(createdAt, {
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: 'numeric',
          })}
        </span>
      </div>
      <HighlightQuote text={text} className={styles.quote} />
    </div>
  )
}
