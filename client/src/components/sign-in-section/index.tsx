import { ReactNode, useState } from 'react'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { JoinTapestriesModal } from '../join-tapestries-modal'
import styles from './styles.module.css'

interface SignInSectionProps {
  children: ReactNode
}

export function SignInSection({ children }: SignInSectionProps) {
  const [joinPopup, setJoinPopup] = useState(false)

  return (
    <div className={styles.root}>
      <Button variant="primary" className={styles.button} onClick={() => setJoinPopup(true)}>
        {children}
      </Button>
      {joinPopup && <JoinTapestriesModal onClose={() => setJoinPopup(false)} />}
    </div>
  )
}
