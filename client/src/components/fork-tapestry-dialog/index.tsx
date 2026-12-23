import { TapestryDialog, TapestryInfo } from '../tapestry-dialog'
import { getCopyName } from 'tapestry-core/src/utils'
import { useAsyncAction } from 'tapestry-core-client/src/components/lib/hooks/use-async-action'
import { backgroundTasks } from '../../services/background-tasks'

interface ForkTapestryDialogProps {
  onClose: () => unknown
  tapestryId: string
  tapestryInfo: TapestryInfo
}

export function ForkTapestryDialog({ onClose, tapestryId, tapestryInfo }: ForkTapestryDialogProps) {
  const { trigger: fork, error } = useAsyncAction(async ({ signal }, info: TapestryInfo) => {
    await backgroundTasks.forkTapestry({ parentId: tapestryId, ...info }, signal)
    onClose()
  })

  return (
    <TapestryDialog
      title={`Duplicate ${tapestryInfo.title}`}
      handleSubmit={fork}
      tapestryInfo={{
        title: getCopyName(tapestryInfo.title),
        description: tapestryInfo.description,
      }}
      submitText="Duplicate"
      onCancel={onClose}
      error={error}
    />
  )
}
