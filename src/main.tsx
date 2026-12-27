import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import './styles.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(<App/>)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(registration => {
    // Check when returning to the app from another tab or the home screen.
    // Never force a reload while a sermon is being edited.
    let lastCheck = Date.now()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck >= 60_000) {
        lastCheck = Date.now()
        void registration.update().catch(() => {})
      }
    })
  }).catch(() => {
    console.warn('Не удалось включить автономный режим.')
  })
}
