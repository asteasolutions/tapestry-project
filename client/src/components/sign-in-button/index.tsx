import { ReactNode, useState } from 'react'
import { Button } from 'tapestry-core-client/src/components/lib/buttons'
import { JoinTapestriesModal } from '../join-tapestries-modal'
import styles from './styles.module.css'

interface SignInButtonProps {
  children: ReactNode
}

export function SignInButton({ children }: SignInButtonProps) {
  const [joinPopup, setJoinPopup] = useState(false)

  return (
    <>
      <Button variant="primary" className={styles.root} onClick={() => setJoinPopup(true)}>
        {children}
      </Button>
      {joinPopup && <JoinTapestriesModal onClose={() => setJoinPopup(false)} />}
    </>
  )
}
