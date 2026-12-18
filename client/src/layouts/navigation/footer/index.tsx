import { Text } from 'tapestry-core-client/src/components/lib/text'
import styles from './styles.module.css'
import LogoWhite from '../../../assets/icons/logo-large-white.svg?react'
import LogoIcon from 'tapestry-core-client/src/assets/icons/logo.svg?react'
import { Link } from 'react-router'
import { SvgIcon } from 'tapestry-core-client/src/components/lib/svg-icon'
import { Breakpoint, useResponsive } from '../../../providers/responsive-provider'

export function Footer() {
  const breakpoint = useResponsive()
  const mdOrLess = breakpoint <= Breakpoint.MD
  const smOrLess = breakpoint <= Breakpoint.SM

  return (
    <div className={styles.root}>
      <div className={styles.links}>
        <Link to={'/'} className={styles.logoLink} aria-label="Tapestries home">
          <SvgIcon Icon={smOrLess ? LogoIcon : LogoWhite} height={25} />
        </Link>
        <Text component="div" variant="bodySm">
          <Link to={'/'}>Home</Link>
        </Text>
        <Text component="div" variant="bodySm">
          <Link to={'/about'}>About</Link>
        </Text>
        <Text
          component="a"
          variant="bodySm"
          href="https://github.com/asteasolutions/tapestry-project"
          target="_blank"
        >
          GitHub
        </Text>
        <Text variant="bodySm" component="a" href="mailto:tapestries@awmt.org">
          Contact
        </Text>
      </div>
      {mdOrLess ? null : (
        <Text variant="bodySm">
          Website content available as <strong>CC-BY-NC | Software License</strong>
        </Text>
      )}
    </div>
  )
}
