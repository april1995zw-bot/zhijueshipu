import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { createLocalStorageRepository } from './repositories/local.ts'
import { App } from './ui/App.tsx'
import './index.css'

registerSW({ immediate: true })

const root = document.getElementById('root')
if (!root) throw new Error('缺少 root')

createRoot(root).render(
  <StrictMode>
    <App repo={createLocalStorageRepository(window.localStorage)} />
  </StrictMode>,
)
