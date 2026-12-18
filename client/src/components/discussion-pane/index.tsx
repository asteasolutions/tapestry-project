import { CommentsList } from '../comments-list'
import { useTapestryData } from '../../pages/tapestry/tapestry-providers'
import { Text } from 'tapestry-core-client/src/components/lib/text'
import styles from './styles.module.css'

export function DiscussionPane() {
  const tapestryId = useTapestryData('id')

  return (
    <div className={styles.root}>
      <Text component="div" variant="bodySm" className={styles.description}>
        Conversation about the whole tapestry
      </Text>
      <CommentsList contextType={'tapestry'} contextId={tapestryId} />
    </div>
  )
}
