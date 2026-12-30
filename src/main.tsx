import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { LanguageProvider } from './i18n/LanguageProvider'
import './styles.css'

const container = document.getElementById('root')
if (!container) {
  throw new Error('Bingo Cards cannot start: index.html has no element with the id "root".')
}

createRoot(container).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
)
