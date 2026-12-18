import { TYPE } from 'tapestry-core/src/data-format/export'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { FilePicker } from 'tapestry-core-client/src/components/lib/file-picker/index'

export interface ImportTapestryButtonProps {
  onSelected: (files: File[]) => unknown
  compact?: boolean
}

export function ImportTapestryButton({ onSelected, compact }: ImportTapestryButtonProps) {
  return (
    <FilePicker accept={TYPE} multiple onChange={onSelected}>
      <Button
        variant="secondary"
        icon="publish"
        aria-label="Import tapestry"
        tooltip={compact ? { side: 'bottom', children: 'Import tapestry' } : undefined}
      >
        {!compact && 'Import'}
      </Button>
    </FilePicker>
  )
}
