import { useState } from 'react'
import { Link } from 'react-router'
import { useObservable } from 'tapestry-core-client/src/components/lib/hooks/use-observable'
import { Snackbar } from 'tapestry-core-client/src/components/lib/snackbar/index'
import { SnackbarData } from 'tapestry-core-client/src/view-model'
import { ExportProgressBar } from '../../components/progress-bar/export-progress-bar'
import { ForkProgressBar } from '../../components/progress-bar/fork-progress-bar'
import { ItemUploadProgressBar } from '../../components/progress-bar/item-upload-progress-bar'
import { backgroundTasks, useActiveExport, useActiveFork } from '../../services/background-tasks'
import styles from './styles.module.css'

interface StatusIndicatorsProps {
  tapestryId: string
}

export function StatusIndicators({ tapestryId }: StatusIndicatorsProps) {
  const activeExport = useActiveExport(tapestryId)
  const activeFork = useActiveFork(tapestryId)
  const [snackbar, setSnackbar] = useState<SnackbarData>()

  useObservable(backgroundTasks, (_oldValue, { exports, forks }, patches) => {
    for (const { path, value } of patches) {
      if (path.at(-1) !== 'status') {
        continue
      }
      if (
        path[0] === 'exports' &&
        value === 'failed' &&
        exports[path[1] as number]?.tapestryId === tapestryId
      ) {
        setSnackbar({ content: 'Error during export', variant: 'error' })
      }
      const fork = path[0] === 'forks' ? forks[path[1] as number] : undefined
      if (fork?.parentId !== tapestryId) {
        continue
      }
      if (value === 'failed') {
        setSnackbar({ content: 'Error during duplication', variant: 'error' })
      } else if (value === 'complete' && fork.tapestryId) {
        setSnackbar({
          content: (
            <>
              Your copy is ready. <Link to={`/t/${fork.tapestryId}/edit`}>Open</Link>
            </>
          ),
          variant: 'success',
        })
      }
    }
  })

  return (
    <>
      <div className={styles.statusIndicators}>
        <ItemUploadProgressBar />
        {activeExport && (
          <ExportProgressBar
            key={activeExport.id}
            progress={activeExport.progress}
            onCancel={() => backgroundTasks.cancelExport(activeExport.id)}
          />
        )}
        {activeFork && <ForkProgressBar key={activeFork.jobId} tapestryFork={activeFork} />}
      </div>
      <Snackbar value={snackbar} onChange={() => setSnackbar(undefined)} />
    </>
  )
}
