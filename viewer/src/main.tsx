import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { GoogleFonts } from 'tapestry-core-client/src/components/lib/icon'

export const router = createBrowserRouter([{ path: '*', element: <App /> }])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GoogleFonts />
    <RouterProvider router={router} />
  </StrictMode>,
)
