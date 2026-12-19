import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './presentation/App.tsx'
import { useGame } from './application/gameStore'
import { bundledCaseRepository } from './infrastructure/caseRepository'

// 開発中だけ、?showcase=1 で素材の見本を出す（本番ビルドには含めない）
const Showcase = import.meta.env.DEV
  ? lazy(() => import('./presentation/scene/models/AssetShowcase').then((m) => ({ default: m.AssetShowcase })))
  : null
const showShowcase = import.meta.env.DEV && new URLSearchParams(location.search).has('showcase')

// 各層のつなぎ込みはここだけで行う（presentation は infrastructure を直接読まない）
useGame.getState().init(bundledCaseRepository)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showShowcase && Showcase ? (
      <Suspense fallback={null}>
        <Showcase />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
