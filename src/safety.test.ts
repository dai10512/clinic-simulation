/// <reference types="node" />
/**
 * 安全の見張り（ハーネス）。コードを変えるたびに `npm test` で自動で確かめる。
 * - 危ない書き方（HTML の直書き・eval など）を入れない
 * - 外のサーバーへ送らない（fetch や外部の URL を使わない）
 * - 開発用の window の出し入れは、開発中だけ
 * - 学習用の注意書きと「開発版（サンプル）」の札を消さない
 * - 症例の人名は「（架空）」と書く
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import caseData from './infrastructure/cases/case-01-parkinsonism.json'

const SRC = join(process.cwd(), 'src')

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name: string) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

/** 見張る対象：テスト以外の TS・TSX */
const files = walk(SRC)
  .filter((p) => /\.(ts|tsx)$/.test(p) && !/\.test\.ts$/.test(p))
  .map((p) => ({ path: relative(process.cwd(), p), text: readFileSync(p, 'utf8') }))

/** コメントを除いた本文（説明の中の URL などで誤って引っかからないように） */
const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

function offenders(pattern: RegExp) {
  return files.filter((f) => pattern.test(code(f.text))).map((f) => f.path)
}

describe('危ない書き方を入れない', () => {
  it('HTML の直書き（dangerouslySetInnerHTML・innerHTML・outerHTML・document.write）を使わない', () => {
    expect(offenders(/dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=|document\.write\(/)).toEqual([])
  })
  it('文字列をコードとして動かす（eval・new Function・文字列の setTimeout）を使わない', () => {
    expect(offenders(/\beval\(|new Function\(|setTimeout\(\s*['"`]|setInterval\(\s*['"`]/)).toEqual([])
  })
  it('外のサーバーへ送らない（fetch・XMLHttpRequest・WebSocket・sendBeacon を使わない）', () => {
    expect(offenders(/\bfetch\(|XMLHttpRequest|new WebSocket\(|sendBeacon\(/)).toEqual([])
  })
  it('外部の URL をコードに書かない（素材は自分のサーバーから読む）', () => {
    expect(offenders(/['"`]https?:\/\/(?!localhost)/)).toEqual([])
  })
})

describe('開発用のつまみは本番に出さない', () => {
  it('window に __ で始まるものを出す行は、どれも開発中だけ（import.meta.env.DEV）', () => {
    const bad: string[] = []
    let seen = 0
    for (const f of files) {
      const lines = code(f.text).split('\n')
      lines.forEach((line, i) => {
        if (!/\.__\w+\s*=/.test(line)) return
        seen++
        // 同じ行で DEV を確かめるか、DEV のときだけ置く部品（DevProbe）の中
        const guarded = line.includes('import.meta.env.DEV') || /function DevProbe/.test(lines.slice(Math.max(0, i - 6), i).join('\n'))
        if (!guarded) bad.push(`${f.path}:${i + 1}`)
      })
    }
    expect(seen).toBeGreaterThanOrEqual(5) // 見張りが空回りしていない（いまある開発用の出し入れを見つけている）
    expect(bad).toEqual([])
  })
  it('DevProbe は開発中だけ置く', () => {
    const scene = files.find((f) => f.path.endsWith('ClinicScene.tsx'))!
    expect(scene.text).toMatch(/import\.meta\.env\.DEV && <DevProbe \/>/)
  })
  it('素材の見本（?showcase=1）は開発中だけ', () => {
    const main = files.find((f) => f.path.endsWith('main.tsx'))!
    expect(main.text).toMatch(/import\.meta\.env\.DEV && new URLSearchParams/)
  })
})

describe('学習用であることを、いつも示す', () => {
  it('注意書きの文は仕様書のとおり', () => {
    // Sidebar.tsx を import すると 3D の部品まで読み込むので、文字として読む
    const sidebar = files.find((f) => f.path.endsWith('Sidebar.tsx'))!.text
    expect(sidebar).toContain("export const DISCLAIMER = '学習用の簡略化で、医療行為の判断には使わないでください'")
  })
  it('サイドバー（ふつう・たたんだとき・パソコンを開いたとき）とタイトルと初回の案内に、注意書きがある', () => {
    const text = (name: string) => files.find((f) => f.path.endsWith(name))!.text
    // サイドバーの3つの形で、それぞれ注意書きを出している
    expect(text('Sidebar.tsx').match(/\{DISCLAIMER\}/g)?.length ?? 0).toBeGreaterThanOrEqual(3)
    expect(text('screens.tsx')).toContain('学習用の簡略化で、医療行為の判断には使わないでください')
    expect(text('RoomHud.tsx')).toContain('{DISCLAIMER}')
  })
  it('「開発版（サンプル）」の札がある', () => {
    const count = (name: string) => files.find((f) => f.path.endsWith(name))!.text.split('開発版（サンプル）').length - 1
    expect(count('Sidebar.tsx')).toBeGreaterThanOrEqual(3)
    expect(count('screens.tsx')).toBeGreaterThanOrEqual(1)
  })
})

describe('症例の人は架空', () => {
  it('患者の名前に「（架空）」と書いてある', () => {
    expect(caseData.patient.name).toMatch(/（架空）$/)
  })
})

describe('ブラウザに残すものは最小限', () => {
  it('localStorage に書くキーは、このゲームの名前つきのものだけ', () => {
    const keys = files.flatMap((f) => [...code(f.text).matchAll(/['"`](clinic-sim[:-][\w-]+)['"`]/g)].map((m) => m[1]))
    const writers = offenders(/localStorage\??\.setItem\(/)
    // 書いている場所は、チュートリアルを見たか と 見た目の設定 の2つだけ
    expect(writers.sort()).toEqual(['src/application/gameStore.ts', 'src/presentation/scene/visualStyle.ts'])
    expect(keys.every((k) => k.startsWith('clinic-sim'))).toBe(true)
  })
})

describe('本番のビルドは、自分のサーバーのものだけを読む（CSP）', () => {
  const config = readFileSync(join(process.cwd(), 'vite.config.ts'), 'utf8')
  it('CSP を本番のビルドに入れている', () => {
    expect(config).toMatch(/plugins: \[[^\]]*cspOnBuild\(\)/)
    expect(config).toContain("apply: 'build'")
  })
  it('スクリプトは自分のサーバーのものだけ。eval・外のサーバー・埋め込みを許さない', () => {
    expect(config).toContain(`"script-src 'self'"`)
    expect(config).toContain(`"object-src 'none'"`)
    expect(config).toContain(`"form-action 'none'"`)
    expect(config).not.toMatch(/unsafe-eval|script-src[^"]*https?:|script-src[^"]*\*/)
  })
})
