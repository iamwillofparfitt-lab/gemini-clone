/**
 * Browser-rendered public-page audit. First run the Python crawler, which
 * enforces robots.txt and same-origin scope. This script only visits those
 * already-approved URLs, at a slow rate. It does not inject scripts, submit
 * forms, log in, or attempt to evade site controls.
 *
 * From tools/typescript:
 *   npm install
 *   npx playwright install chromium
 *   npm run audit -- ../crawl-results.json
 */
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

type Inventory = { pages: Array<{ url: string }> }
const input = resolve(process.argv[2] ?? '../crawl-results.json')
const output = resolve(process.argv[3] ?? '../browser-audit.json')
const inventory = JSON.parse(await readFile(input, 'utf8')) as Inventory
const urls = [...new Set(inventory.pages.map((page) => page.url))].slice(0, 80)
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, userAgent: 'GeminiCloneResearchBot/1.0 (public page visual audit)' })
const records = []

try {
  for (const url of urls) {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' || !['gemini.com', 'www.gemini.com'].includes(parsed.hostname)) continue
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    try {
      const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 })
      await page.locator('body').waitFor({ state: 'visible', timeout: 10000 })
      const title = await page.title()
      const headings = await page.locator('h1,h2,h3').allTextContents()
      const navigation = await page.locator('header a, nav a').allTextContents()
      const mainText = (await page.locator('main').innerText().catch(() => '')).slice(0, 8000)
      records.push({ url, status: response?.status() ?? null, title, headings: headings.map((x) => x.trim()).filter(Boolean), navigation: navigation.map((x) => x.trim()).filter(Boolean), mainText, pageErrors: [...errors] })
      console.log(`${response?.status() ?? 'no response'} ${url} — ${title}`)
    } catch (error) {
      records.push({ url, status: null, pageErrors: [...errors, String(error)] })
      console.warn(`Could not inspect ${url}: ${String(error)}`)
    }
    page.removeAllListeners('pageerror')
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 1500))
  }
} finally {
  await browser.close()
}
await writeFile(output, JSON.stringify({ generatedAt: new Date().toISOString(), pages: records }, null, 2) + '\n')
console.log(`Wrote browser-rendered audit for ${records.length} pages to ${output}`)
