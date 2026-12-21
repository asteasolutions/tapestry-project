import { ReactNode, createContext, useContext, useSyncExternalStore } from 'react'
import { ContextHookInvocationError } from 'tapestry-core-client/src/errors'

export enum Breakpoint {
  XS = 380,
  SM = 600,
  MD = 900,
  LG = 1200,
  XL = Infinity,
}

export function breakpointForWidth(width: Breakpoint) {
  if (width <= Breakpoint.XS) {
    return Breakpoint.XS
  }
  if (width <= Breakpoint.SM) {
    return Breakpoint.SM
  }
  if (width <= Breakpoint.MD) {
    return Breakpoint.MD
  }
  if (width <= Breakpoint.LG) {
    return Breakpoint.LG
  }
  return Breakpoint.XL
}

export function subscribeToWindowResize(onResize: () => void) {
  window.addEventListener('resize', onResize)
  return () => window.removeEventListener('resize', onResize)
}

const ResponsiveContext = createContext<Breakpoint | null>(null)

export interface ResponsiveProviderProps {
  children: ReactNode
}

export function ResponsiveProvider({ children }: ResponsiveProviderProps) {
  const breakpoint = useSyncExternalStore(subscribeToWindowResize, () =>
    breakpointForWidth(window.innerWidth),
  )

  return <ResponsiveContext value={breakpoint}>{children}</ResponsiveContext>
}

export function useResponsive(): Breakpoint {
  const context = useContext(ResponsiveContext)
  if (!context) {
    throw new ContextHookInvocationError('ResponsiveProvider')
  }
  return context
}
