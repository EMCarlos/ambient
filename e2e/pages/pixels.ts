import type { Page } from '@playwright/test'

/** Average colour of a screenshot, as [r, g, b]. */
export function averageOf(page: Page, shot: Buffer) {
  return page.evaluate(async (data) => {
    const img = new Image()
    img.src = `data:image/png;base64,${data}`
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, 64, 64)
    const { data: px } = ctx.getImageData(0, 0, 64, 64)
    return [0, 1, 2].map((c) => px.reduce((sum, v, i) => (i % 4 === c ? sum + v : sum), 0) / 4096)
  }, shot.toString('base64'))
}

/** Colour of a small square of the page around a point, in CSS pixels. */
export async function colorAround(page: Page, x: number, y: number, side = 4) {
  return averageOf(page, await page.screenshot({ clip: { x: x - side / 2, y: y - side / 2, width: side, height: side } }))
}
