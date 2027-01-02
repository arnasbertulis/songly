import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { restoreSession } from './storage/savedSession'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Root element is missing')
}

addEventListener('vite:preloadError', () => void reloadIfOutdated().catch(() => undefined))

void restoreSession().then((savedSession) =>
  createRoot(root).render(
    <StrictMode>
      <App savedSession={savedSession} />
    </StrictMode>,
  ),
)

/** A new version has other file names, so a page opened before it can no longer load its files. */
async function reloadIfOutdated() {
  const ownScript = document.querySelector('script[type="module"][src]')?.getAttribute('src')
  const response = await fetch(location.pathname, { cache: 'no-store' })

  if (response.ok && ownScript && !(await response.text()).includes(ownScript)) {
    location.reload()
  }
}
