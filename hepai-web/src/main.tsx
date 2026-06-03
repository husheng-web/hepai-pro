import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { ToastProvider } from './components/ui/Toast'
import { AppStoreProvider } from './store/appStore'
import { AppRouter } from './router'
import './styles/globals.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <AppStoreProvider>
        <ToastProvider>
          <AppRouter />
        </ToastProvider>
      </AppStoreProvider>
    </HashRouter>
  </StrictMode>,
)
