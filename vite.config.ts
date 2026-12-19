import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // three 系は重くて変わらないので別ファイルに分け、ブラウザのキャッシュと並列の読み込みを効かせる
        codeSplitting: {
          groups: [
            { name: 'vendor-three', test: /node_modules[\\/](three|@react-three|three-stdlib|troika-.*|meshline|camera-controls|maath)[\\/]/, priority: 20 },
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler|zustand)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
  server: {
    port: 5199,
    // Claude Code の sandbox の中ではファイルの変更通知が届かず、画面が自動で更新されないため、
    // 一定間隔でファイルを見に行く方式にする
    watch: { usePolling: true, interval: 500 },
  },
})
