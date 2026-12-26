import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import './styles.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(<App/>)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    console.warn('Не удалось включить автономный режим.')
  })
}
