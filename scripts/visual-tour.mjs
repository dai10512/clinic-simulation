// 1症例を通しで遊び、要所でスクリーンショットを撮る。開くのは localhost:5199 だけ（npm run dev を先に起動）
// playwright-core の場所は PLAYWRIGHT_CORE で渡せる（入っていなければ npx playwright の置き場所を指す）
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? 'playwright-core')
const OUT = process.argv[2]
if (!OUT) { console.error('使い方: node scripts/visual-tour.mjs <保存先のフォルダ>'); process.exit(1) }
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
const errs = []
p.on('pageerror', (e) => errs.push(e.message))
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` })
await p.goto('http://localhost:5199'); await p.waitForTimeout(2500); await shot('01-title')
await p.locator('button.primary').first().click(); await p.waitForTimeout(800); await shot('02-reception')
await p.getByRole('button', { name: '診察室に呼ぶ' }).click(); await p.waitForTimeout(6000); await shot('03-entering')
await p.waitForTimeout(15000); await shot('04-seated')
await p.locator('button[data-item-id=symptoms]').click(); await p.waitForTimeout(800); await shot('05-ask')
for (const id of ['onset','meds']) { await p.locator(`button[data-item-id=${id}]`).click(); await p.waitForTimeout(300) }
await p.locator('button.advance').first().click(); await p.waitForTimeout(500)
await p.locator('button[data-item-id=gait]').click(); await p.waitForTimeout(2500); await shot('06-gait')
await p.waitForTimeout(6000)
await p.locator('button[data-item-id=hand]').click(); await p.waitForTimeout(2000); await shot('07-hand')
for (const id of ['arm','patellar']) { await p.locator(`button[data-item-id=${id}]`).click(); await p.waitForTimeout(2500) }
await p.getByRole('button', { name: '🏠 全体' }).click(); await p.waitForTimeout(2500); await shot('08-overview')
await p.getByRole('button', { name: '👤 目線' }).click(); await p.waitForTimeout(1500)
await p.getByRole('button', { name: /パソコンでカルテを書く/ }).first().click(); await p.waitForTimeout(2500)
const t = p.getByRole('button', { name: /わかった/ }); if (await t.count()) await t.click()
const sb = p.locator('aside.pc-ref')
const secs = ['S','S','S','O','O','O','O']
for (let i = 0; i < secs.length; i++) { await sb.locator('li.ref-card').nth(i).getByRole('button', { name: secs[i] + ' に入れる' }).click(); await p.waitForTimeout(250) }
await p.waitForTimeout(1000); await shot('09-pc')
await p.locator('.pc-onscreen .proceed-btn, .proceed-btn').first().click(); await p.waitForTimeout(1500); await shot('10-decision')
const choices = p.locator('label.choice')
if (await choices.count()) { await choices.first().click(); await p.waitForTimeout(200) }
const all = await choices.count(); if (all > 3) await choices.nth(3).click()
await p.waitForTimeout(300); await shot('10b-decision-picked')
const sub = p.locator('.decision-actions button.primary'); if (await sub.count()) { await sub.last().click(); await p.waitForTimeout(1500); await shot('11-result') }
console.log('errors', JSON.stringify(errs))
await b.close()
