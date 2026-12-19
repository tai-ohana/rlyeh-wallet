import { toPng } from 'html-to-image'

const GRAY_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAOXn6wAAACwAAAAAAQABAAACAkQBADs='

export async function exportProfileCardAsPng(element: HTMLElement, filename: string) {
  // Wait for any pending images / fonts to be ready
  if (document.fonts?.ready) {
    await document.fonts.ready
  }

  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    cacheBust: true,
    // 読み込めない画像があっても、灰色で埋めて書き出しを続ける
    imagePlaceholder: GRAY_PIXEL,
    skipFonts: true,
    width: element.offsetWidth,
    height: element.offsetHeight,
  })

  const link = document.createElement('a')
  link.download = filename
  link.href = dataUrl
  link.click()
}
