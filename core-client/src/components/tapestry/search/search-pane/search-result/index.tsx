import clsx from 'clsx'
import { escapeRegExp } from 'lodash-es'
import { Link } from 'react-router'
import { useTapestryConfig } from '../../..'
import { Icon, IconName } from '../../../../../../src/components/lib/icon/index'
import { Text } from '../../../../../../src/components/lib/text/index'
import { toggleOutline } from '../../../../../view-model/store-commands/tapestry'
import styles from './styles.module.css'
import { InternalNavigationState } from '../../../../../stage/controller/item-controller'

export interface SearchResultProps {
  query: string
  title?: string
  description: string
  icon: IconName
  thumbnail?: string
  id: string
  onClick: (id: string) => unknown
  highlighted?: boolean
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) {
    return text
  }

  return text
    .split(new RegExp(`(${escapeRegExp(query)})`, 'i'))
    .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))
}

export function SearchResult({
  query,
  title,
  description,
  icon,
  thumbnail,
  id,
  onClick,
  highlighted,
}: SearchResultProps) {
  const { useDispatch } = useTapestryConfig()

  const dispatch = useDispatch()

  return (
    <Link
      to={{ search: `focus=${id}` }}
      state={{ timestamp: Date.now() } satisfies InternalNavigationState}
      className={clsx(styles.root, { [styles.highlighted]: highlighted })}
      onFocus={() => dispatch(toggleOutline(id))}
      onMouseOver={() => dispatch(toggleOutline(id))}
      onBlur={() => dispatch(toggleOutline(id))}
      onMouseOut={() => dispatch(toggleOutline(id))}
      onClick={() => onClick(id)}
    >
      <div className={styles.itemTypeIcon}>
        <Icon icon={icon} filled />
      </div>
      <div className={styles.resultContentContainer}>
        <Text variant="bodySm" ellipsize>
          {title ? <Highlight text={title} query={query} /> : 'Untitled'}
        </Text>
        <Text variant="bodyXs" ellipsize className={styles.description}>
          <Highlight text={description} query={query} />
        </Text>
      </div>
      <div className={styles.thumbnail}>{thumbnail && <img src={thumbnail} />}</div>
    </Link>
  )
}
