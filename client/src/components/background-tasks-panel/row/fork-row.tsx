import { useNavigate } from 'react-router'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { JobStatus } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry-create-job'
import { TapestryFork } from '../../../services/background-tasks'
import { IMPORT_ROW_STATUS } from './import-row'
import { Row } from '.'

const FORK_MESSAGES: Partial<Record<JobStatus, string>> = {
  failed: 'Duplication failed',
}

export function ForkRow({ name, status, progress, tapestryId }: TapestryFork) {
  const navigate = useNavigate()

  return (
    <Row
      icon="content_copy"
      name={name}
      status={IMPORT_ROW_STATUS[status]}
      percent={status === 'processing' ? progress * 100 : undefined}
      message={FORK_MESSAGES[status]}
    >
      {status === 'complete' && tapestryId && (
        <Button variant="clear" size="small" onClick={() => void navigate(`/t/${tapestryId}/edit`)}>
          Open
        </Button>
      )}
    </Row>
  )
}
