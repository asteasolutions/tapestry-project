import { useLocation } from 'react-router'
import { Modal } from 'tapestry-core-client/src/components/lib/modal/index'
import { Button } from 'tapestry-core-client/src/components/lib/buttons/index'
import { Icon, IconName } from 'tapestry-core-client/src/components/lib/icon/index'
import { SvgIcon } from 'tapestry-core-client/src/components/lib/svg-icon/index'
import { Text } from 'tapestry-core-client/src/components/lib/text/index'
import { AUTH_PROVIDERS } from '../../auth/providers-registry'
import Logo from '../../assets/icons/logo-large.svg?react'
import IALogo from '../../assets/icons/ia-logo-circle-grey.svg?react'
import styles from './styles.module.css'

const FEATURES: { icon: IconName; label: string }[] = [
  { icon: 'lock', label: 'Private by default' },
  { icon: 'visibility_off', label: 'No tracking' },
  { icon: 'block', label: 'No ads' },
  { icon: 'code', label: 'Open source' },
]

interface LoginMenuProps {
  open: boolean
  onOpenChange: (open: boolean) => unknown
}

export function LoginMenu({ open, onOpenChange }: LoginMenuProps) {
  const { pathname } = useLocation()
  const isSite = pathname === '/' || pathname.startsWith('/about')

  return (
    <>
      <Button onClick={() => onOpenChange(true)}>{isSite ? 'Try Tapestries' : 'Log in'}</Button>

      {open && (
        <Modal onClose={() => onOpenChange(false)} classes={{ root: styles.root }}>
          <div className={styles.header}>
            <SvgIcon Icon={Logo} size={44} viewBox="0 0 32 32" />
            <Text variant="h5" style={{ fontWeight: 600 }}>
              Log in to Tapestries
            </Text>
            <Text className={styles.subtitle}>
              A space for thinking and sharing knowledge. Log in to create, collaborate, or comment.
            </Text>
          </div>
          <div className={styles.providerList}>
            {AUTH_PROVIDERS.map(({ id, component: ProviderComponent }) => (
              <div key={id} className={styles.providerRow}>
                <ProviderComponent />
              </div>
            ))}
          </div>
          <Text variant="bodySm" className={styles.hint}>
            New here? Pick any account and we&apos;ll set you up in two quick steps.
          </Text>
          <hr className={styles.separator} />
          <div className={styles.features}>
            {FEATURES.map(({ icon, label }) => (
              <span key={label} className={styles.feature}>
                <Icon icon={icon} size={18} />
                {label}
              </span>
            ))}
          </div>
          <div className={styles.partnership}>
            <Text variant="bodySm">Built in partnership with</Text>
            <span className={styles.iaLogo}>
              <SvgIcon Icon={IALogo} size={60} />
              <span>
                Internet
                <br />
                Archive
              </span>
            </span>
          </div>
        </Modal>
      )}
    </>
  )
}
