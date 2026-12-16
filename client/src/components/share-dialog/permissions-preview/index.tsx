import { TapestryDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import styles from './styles.module.css'
import { Avatar } from '../../avatar'
import { PublicUserProfileDto } from 'tapestry-shared/src/data-transfer/resources/dtos/user'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { fullName } from '../../../model/data/utils'
import { useSession } from '../../../layouts/session'
import { Icon } from 'tapestry-core-client/src/components/lib/icon'
import { partition } from 'lodash'
import { TapestryAccessDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry-access'

function getNames(people: PublicUserProfileDto[], userId: string) {
  const [user, others] = partition(people, (p) => p.id === userId)
  if (others.length === 0) {
    return `${fullName(user[0])} (you)`
  }

  if (others.length === 1) {
    return `You and ${fullName(others[0])}`
  }

  if (others.length === 2) {
    return `You, ${fullName(others[0])} and ${fullName(others[1])}`
  }

  return `You, ${fullName(others[0])}, ${fullName(others[1])} and ${others.length - 2} other(s)`
}

interface PermissionsPreviewProps {
  tapestry: TapestryDto
  peopleWithAccess: TapestryAccessDto[]
  onViewAll: () => void
}

const MAX_AVATARS = 5

export function PermissionsPreview({
  tapestry,
  peopleWithAccess,
  onViewAll,
}: PermissionsPreviewProps) {
  const { user } = useSession()

  const isOwner = useSession().user?.id === tapestry.ownerId

  const people = [
    tapestry.owner,
    ...peopleWithAccess.map(({ user }) => user),
  ] as PublicUserProfileDto[]

  return (
    <div className={styles.root}>
      <Text component="div" style={{ fontWeight: 600 }}>
        {`People with Edit Privileges (${people.length})`}
      </Text>
      <div className={styles.peopleWithAccessContent}>
        <div className={styles.avatarsWrapper}>
          <div className={styles.avatarsContainer}>
            {people.slice(0, MAX_AVATARS).map((user) => (
              <Avatar user={user} key={user.id} />
            ))}
            {people.length > MAX_AVATARS && <Text>{`+${people.length - MAX_AVATARS}`}</Text>}
          </div>
          <Text variant="bodyXs">{getNames(people, user!.id)}</Text>
        </div>
        {people.length === 1 ? (
          <Text variant="bodyXs">Owner</Text>
        ) : (
          <Button
            variant="tertiary"
            aria-label="List all people with access"
            onClick={() => onViewAll()}
          >
            {isOwner ? 'Edit access' : 'View all'} <Icon icon="chevron_right" />
          </Button>
        )}
      </div>
    </div>
  )
}
