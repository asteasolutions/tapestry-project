import { SvgIcon } from 'tapestry-core-client/src/components/lib/svg-icon'
import styles from './styles.module.css'
import { UserMenu } from '../../../components/user-menu'
import { useSession } from '../../session'
import { LoginButton } from '../../../auth'
import Logo from '../../../assets/icons/logo-large.svg?react'
import LogoIcon from '../../../assets/icons/logomark-color.svg?react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ADMIN_ROOT, adminPath, DASHBOARD_ROOT, dashboardPath } from '../../../utils/paths'
import { Button, IconButton } from 'tapestry-core-client/src/components/lib/buttons'
import { Breakpoint, useResponsive } from '../../../providers/responsive-provider'
import { useState } from 'react'
import { clickTracking } from '../../../services/analytics'
import clsx from 'clsx'
import { MobileNavDrawer, NavButton } from './mobile-nav-drawer'
import { ImportTapestryButton } from '../../../pages/dashboard/import-tapestry-button'
import { CreateTapestryDialog } from '../../../components/create-tapestry-dialog'
import { backgroundTasks } from '../../../services/background-tasks'
import { UserDto } from 'tapestry-shared/src/data-transfer/resources/dtos/user'

function getButtons(pathname: string, isSite: boolean, user: UserDto | null): NavButton[] {
  return [
    ...(isSite ? [{ to: '/about', label: 'About', active: pathname.startsWith('/about') }] : []),
    {
      to: dashboardPath('public'),
      label: 'Gallery',
      active: pathname.startsWith(dashboardPath('public')),
      tracking: clickTracking('Header Gallery'),
    },
    ...(user && !isSite
      ? [
          {
            to: dashboardPath('home'),
            label: 'My Tapestries',
            active: pathname.startsWith(dashboardPath('home')),
          },
          {
            to: dashboardPath('bookmarks'),
            label: 'Bookmarks',
            active: pathname.startsWith(dashboardPath('bookmarks')),
          },
          {
            to: dashboardPath('shared'),
            label: 'Shared with me',
            active: pathname.startsWith(dashboardPath('shared')),
          },
        ]
      : []),
    ...(user?.role === 'admin' && !isSite
      ? [{ to: adminPath('tapestries'), label: 'Admin', active: pathname.startsWith(ADMIN_ROOT) }]
      : []),
  ]
}

export function Header() {
  const { user } = useSession()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const breakpoint = useResponsive()
  const compactActions = breakpoint <= Breakpoint.LG
  const smOrLess = breakpoint <= Breakpoint.SM
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const [creatingTapestry, setCreatingTapestry] = useState(false)

  const isSite = pathname === '/' || pathname.startsWith('/about')
  const buttons = getButtons(pathname, isSite, user)
  const isPortal = !!user && !isSite

  return (
    <div className={clsx(styles.root, { [styles.portal]: isPortal })}>
      <IconButton
        className={styles.mobileNavButton}
        icon="menu"
        aria-label="Navigation menu"
        onClick={() => setIsMobileNavOpen(true)}
        isActive={isMobileNavOpen}
      />
      <MobileNavDrawer
        isOpen={isMobileNavOpen}
        buttons={buttons}
        onClose={() => setIsMobileNavOpen(false)}
      />
      <Link
        to={user ? dashboardPath('home') : '/'}
        className={styles.iconLink}
        aria-label="Tapestries home"
      >
        {smOrLess ? <SvgIcon Icon={LogoIcon} size={28} /> : <SvgIcon Icon={Logo} width={150} />}
      </Link>
      <nav className={styles.navigation}>
        {buttons.map((b) => (
          <Button
            key={b.to}
            to={b.to}
            component={Link}
            variant="tertiary"
            {...b.tracking}
            className={clsx({ [styles.active]: b.active })}
          >
            {b.label}
          </Button>
        ))}
      </nav>
      <div className={styles.actions}>
        {isPortal && (
          <>
            <Button
              variant="primary"
              icon="add"
              aria-label="New tapestry"
              tooltip={compactActions ? { side: 'bottom', children: 'New tapestry' } : undefined}
              onClick={() => setCreatingTapestry(true)}
            >
              {!compactActions && 'New'}
            </Button>
            <ImportTapestryButton
              compact={compactActions}
              onSelected={(files) => {
                if (!pathname.startsWith(DASHBOARD_ROOT) || pathname.startsWith(ADMIN_ROOT)) {
                  void navigate(dashboardPath('home'))
                }
                void backgroundTasks.importTapestries(files)
              }}
            />
          </>
        )}
        {user ? <UserMenu user={user} /> : <LoginButton />}
      </div>
      {creatingTapestry && <CreateTapestryDialog onCancel={() => setCreatingTapestry(false)} />}
    </div>
  )
}
