import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './presentation/App.tsx'
import { useGame } from './application/gameStore'
import { bundledCaseRepository } from './infrastructure/caseRepository'

// 各層のつなぎ込みはここだけで行う（presentation は infrastructure を直接読まない）
useGame.getState().init(bundledCaseRepository)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
