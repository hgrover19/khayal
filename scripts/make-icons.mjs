// Draws the app icon and saves every size it's needed in. Run: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

// The same shape as src/components/Logo.tsx, with lighter leaves to stand out on green.
const ring = (count, radius, bump, fill) =>
  `<g fill="${fill}">${Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + count
    return `<circle cx="${(Math.cos(a) * radius).toFixed(2)}" cy="${(Math.sin(a) * radius).toFixed(2)}" r="${bump}"/>`
  }).join('')}</g>`
const flower = `${ring(14, 18.5, 5.6, '#f6a821')}<circle r="13" fill="#ee8a16"/>${ring(10, 11.5, 4.6, '#ee8a16')}${ring(7, 5.5, 3.9, '#f6a821')}<circle r="3.4" fill="#df6f12"/>`
const leaf = '<path d="M0 35C2 20 13 11 34 5C36 23 25 36 0 35Z" fill="#b5cf85"/>'
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1d5a41"/><g transform="translate(256 246) scale(5)"><g transform="translate(0 -8)">${flower}</g>${leaf}<g transform="scale(-1 1)">${leaf}</g></g></svg>\n`
writeFileSync('public/icon.svg', svg)

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${svg}`)
  await page.screenshot({ path: `public/${name}.png` })
  await page.close()
}
await browser.close()
