import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5199,
    // Claude Code の sandbox の中ではファイルの変更通知が届かず、画面が自動で更新されないため、
    // 一定間隔でファイルを見に行く方式にする
    watch: { usePolling: true, interval: 500 },
  },
})
