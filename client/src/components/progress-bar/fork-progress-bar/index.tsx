import { useState } from 'react'
import { TapestryFork } from '../../../services/background-tasks'
import { ProgressBar } from '..'

interface ForkProgressBarProps {
  tapestryFork: TapestryFork
}

export function ForkProgressBar({ tapestryFork: { status, progress } }: ForkProgressBarProps) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) {
    return null
  }

  return (
    <ProgressBar
      label={status === 'processing' ? 'Duplicating tapestry' : 'Preparing copy…'}
      percent={status === 'processing' ? progress * 100 : undefined}
      onDismiss={() => setDismissed(true)}
      dismissLabel="Hide"
      dismissTooltip="Hide (duplication continues)"
    />
  )
}
