// ローカル開発サーバーだけを、既存の Chrome プロファイルから分離して確認する。
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const origin = 'http://127.0.0.1:5199'
const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'tmp', 'layout-review')
mkdirSync(output, { recursive: true })
const profile = mkdtempSync(join(output, 'chrome-profile-'))
const browser = spawn(process.env.CHROME_BIN ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless', '--remote-debugging-pipe', `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--disable-sync', '--disable-extensions',
  '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] })

let id = 0
let buffered = ''
const pending = new Map()
const handlers = new Map()
const exited = new Promise((resolve) => browser.once('close', resolve))
browser.on('error', (error) => {
  for (const { reject } of pending.values()) reject(error)
})
browser.on('close', () => {
  for (const { reject } of pending.values()) reject(new Error('テスト用 Chrome が終了しました'))
})

function command(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const message = { id: ++id, method, params, sessionId }
    const timeout = setTimeout(() => {
      pending.delete(message.id)
      reject(new Error(`Chrome から応答がありません: ${method}`))
    }, 10_000)
    pending.set(message.id, {
      resolve: (result) => { clearTimeout(timeout); resolve(result) },
      reject: (error) => { clearTimeout(timeout); reject(error) },
    })
    browser.stdio[3].write(`${JSON.stringify(message)}\0`)
  })
}

browser.stdio[4].setEncoding('utf8')
browser.stdio[4].on('data', (chunk) => {
  buffered += chunk
  let end
  while ((end = buffered.indexOf('\0')) !== -1) {
    const message = JSON.parse(buffered.slice(0, end))
    buffered = buffered.slice(end + 1)
    if (message.id) {
      const waiter = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) waiter?.reject(new Error(message.error.message))
      else waiter?.resolve(message.result)
    } else {
      handlers.get(message.method)?.(message.params)
    }
  }
})

try {
  const { targetId } = await command('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await command('Target.attachToTarget', { targetId, flatten: true })
  const send = (method, params) => command(method, params, sessionId)

  handlers.set('Fetch.requestPaused', ({ request, requestId }) => {
    const url = new URL(request.url)
    const local = url.origin === origin || url.protocol === 'data:' || url.protocol === 'blob:'
    void send(local ? 'Fetch.continueRequest' : 'Fetch.failRequest',
      local ? { requestId } : { requestId, errorReason: 'BlockedByClient' }).catch(() => {})
  })
  const errors = []
  handlers.set('Runtime.exceptionThrown', ({ exceptionDetails }) => {
    errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text)
  })
  await send('Fetch.enable')
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })

  const sizes = [
    { name: 'wide', width: 1280, height: 800 },
    { name: 'portrait', width: 390, height: 844 },
    { name: 'landscape', width: 844, height: 390 },
  ]
  const size = ({ width, height }) => send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: false,
  })
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const waitFor = async (expression, timeout = 25_000) => {
    const deadline = Date.now() + timeout
    while (Date.now() < deadline) {
      const value = await evaluate(expression)
      if (value) return value
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
    throw new Error(`待機時間を超えました: ${expression}`)
  }
  const click = async (selector) => {
    const query = JSON.stringify(selector)
    await waitFor(`!!document.querySelector(${query})`)
    const point = await waitFor(`(() => {
      const node = document.querySelector(${query})
      if (!node || node.disabled || node.closest('[inert], [hidden]')) return null
      node.scrollIntoView({ block: 'center', behavior: 'instant' })
      const rect = node.getBoundingClientRect()
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2
      return rect.width && rect.height && node.contains(document.elementFromPoint(x, y)) ? { x, y } : null
    })()`, 3_000)
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 })
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 })
  }
  const capture = async (name) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(output, `${name}.png`), Buffer.from(data, 'base64'))
  }
  const checkLayout = async (name, stageSelector, extraSelector = null) => {
    const pane = JSON.stringify(stageSelector)
    await waitFor(`!!document.querySelector(${pane}) && !!document.querySelector(".sidebar .disclaimer")`)
    await evaluate(`(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      await Promise.allSettled(document.getAnimations().filter((animation) =>
        animation.effect?.getTiming().iterations !== Infinity).map((animation) => animation.finished))
    })()`)
    const geometry = await evaluate(`(() => {
      const box = (selector) => document.querySelector(selector)?.getBoundingClientRect().toJSON()
      return { sidebar: box('.sidebar'), stage: box(${pane}), notice: box('.sidebar .disclaimer'),
        extra: ${JSON.stringify(extraSelector)} && box(${JSON.stringify(extraSelector)}),
        width: innerWidth, height: innerHeight }
    })()`)
    await capture(name)
    const { sidebar, stage, notice, extra, width, height } = geometry
    const nonempty = (rect) => rect && rect.width > 1 && rect.height > 1
    const contains = (a, b) => b.left >= a.left - 1 && b.top >= a.top - 1 &&
      b.right <= a.right + 1 && b.bottom <= a.bottom + 1
    const intersects = (a, b) => Math.min(a.right, b.right) > Math.max(a.left, b.left) &&
      Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top)
    assert.ok(nonempty(sidebar) && nonempty(stage) && nonempty(notice), `領域が表示されていません: ${name}`)
    assert.ok(!intersects(sidebar, stage), `操作欄が主画面に重なっています: ${name}`)
    const viewport = { left: 0, top: 0, right: width, bottom: height }
    assert.ok(contains(viewport, sidebar) && contains(viewport, stage), `画面外にはみ出しています: ${name} ${JSON.stringify(geometry)}`)
    assert.ok(contains(sidebar, notice), `注意書きが操作欄に収まっていません: ${name}`)
    if (extraSelector) {
      assert.ok(nonempty(extra) && contains(sidebar, extra) && !intersects(stage, extra), `案内が領域外にあります: ${name}`)
    }
    console.log(`PASS ${name}: ${width}×${height}`)
  }

  await size(sizes[0])
  await send('Page.navigate', { url: origin + '/' })
  await click('.case-btn')
  await checkLayout('reception-wide', '[data-phase="reception"] .overlay')
  await click('[data-phase="reception"] .overlay .primary')
  await waitFor('!!document.querySelector(".scene-layer canvas")')
  for (const viewport of sizes) {
    await size(viewport)
    await checkLayout(`room-guide-${viewport.name}`, '.scene-layer', '.panel-guide-header button')
  }
  await size(sizes[0])
  await click('.panel-guide button')
  const question = 'button[data-item-id]:not(:disabled)'
  await waitFor(`!!document.querySelector(${JSON.stringify(question)})`)
  await evaluate(`document.querySelector(${JSON.stringify(question)}).focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 })
  await waitFor('!!document.querySelector(".panel-feedback")')
  assert.ok(await evaluate('document.querySelector(".stand-toggle button").textContent.includes("立つ")'))
  for (const viewport of sizes) {
    await size(viewport)
    await checkLayout(`room-feedback-${viewport.name}`, '.scene-layer', '.panel-feedback')
  }
  await size(sizes[1])
  await click('.sidebar .sb-collapse')
  await checkLayout('room-collapsed-portrait', '.scene-layer', '.panel-feedback')
  await click('.sidebar.collapsed .sb-collapse')
  await click('.sidebar button[aria-label="操作方法"]')
  await checkLayout('room-controls-portrait', '.scene-layer', '#controls-guide h3')
  await click('#controls-guide button')
  await click('#step-2')
  await click('[data-item-id="hand"]')
  await waitFor('document.querySelector(".panel-feedback strong")?.textContent === "診察所見"')
  await checkLayout('exam-feedback-portrait', '.scene-layer', '.panel-feedback')
  assert.ok(await evaluate(`(() => {
    const button = document.querySelector('[data-open-chart]')
    const rect = button.getBoundingClientRect()
    return button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
  })()`), '診察リストのスクロール後にカルテのボタンが見えません')
  await size(sizes[0])
  await click('[data-open-chart]')
  await click('.pc-ref .panel-guide button')
  for (const viewport of sizes) {
    await size(viewport)
    await checkLayout(`chart-${viewport.name}`, '.chart-reader')
  }
  await size(sizes[1])
  await click('.chart-reader .proceed-btn')
  await waitFor('!!document.querySelector(".chart-reader .proceed-confirm")')
  const anchored = await evaluate(`(() => {
    const confirm = document.querySelector('.chart-reader .proceed-confirm')
    const button = document.querySelector('.chart-reader .proceed-btn')
    return confirm.previousElementSibling === button &&
      confirm.getBoundingClientRect().top >= button.getBoundingClientRect().bottom
  })()`)
  assert.ok(anchored, '確認が「判断へ進む」の直下にありません')
  await capture('chart-confirm-portrait')
  await click('.chart-reader .proceed-confirm button:not(.primary)')
  await waitFor('!document.querySelector(".chart-reader .proceed-confirm")')
  await waitFor('document.activeElement === document.querySelector(".chart-reader .proceed-btn")', 2_000)
  await click('.chart-reader .proceed-btn')
  await waitFor('!!document.querySelector(".chart-reader .proceed-confirm")')
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await waitFor('!!document.querySelector(".chart-reader") && !document.querySelector(".chart-reader .proceed-confirm")', 3_000)
  await click('.chart-reader-actions button:not(.chart-reader-close)')
  await waitFor('document.activeElement === document.querySelector(".pc-ref .ref-put.s")', 2_000)
  await click('.pc-ref .ref-put.s')
  await waitFor('/残り 1 件/.test(document.querySelector(".chart-reader .chart-progress").textContent)')
  await click('.chart-reader .chart-undo')
  await waitFor('/残り 2 件/.test(document.querySelector(".chart-reader .chart-progress").textContent)')
  await click('.pc-ref .ref-put.s')
  await click('.pc-ref [data-card-id="hand"] .ref-put.o')
  await waitFor('/残り 0 件/.test(document.querySelector(".chart-reader .chart-progress").textContent)')
  await click('.chart-reader .proceed-btn')
  await checkLayout('decision-portrait', '[data-phase="decision"] .overlay')
  await click('.decision-grid fieldset:nth-child(1) .choice')
  await click('.decision-grid fieldset:nth-child(2) .choice')
  await click('.decision-actions button.primary')
  await checkLayout('result-portrait', '[data-phase="result"] .overlay')
  assert.ok(await evaluate('!!document.querySelector(".sidebar.collapsed")'))
  await click('.result-overview a[href="#review-history"]')
  await click('#review-history a[href="#step-1"]')
  await waitFor('document.activeElement.matches(".review-row")', 3_000)
  await checkLayout('result-review-link-portrait', '.overlay')
  await size(sizes[0])
  await checkLayout('result-wide', '.overlay')
  assert.deepEqual(errors, [])
  console.log(`画面記録: ${output}`)
} finally {
  browser.kill('SIGTERM')
  await exited
  rmSync(profile, { recursive: true, force: true })
}
