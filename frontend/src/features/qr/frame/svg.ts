/** Reads SVG source and leaves its elements ready to go inside another SVG. */
export function parseSvg(source: string, owner: Document): Element {
  const parsed = new DOMParser().parseFromString(source, 'image/svg+xml')
  if (parsed.querySelector('parsererror')) throw new Error('The drawing is not a valid SVG')
  return owner.importNode(parsed.documentElement, true)
}

export interface Drawing {
  viewBox: [x: number, y: number, width: number, height: number]
  content: string
}

/** What a file draws, with ids that cannot clash with those of the other drawings around it. */
export function inlineDrawing(source: string, prefix: string): Drawing {
  const [, attributes = '', content] = /<svg([^>]*)>([\s\S]*)<\/svg>/.exec(source) ?? []
  const viewBox = /viewBox="([^"]+)"/.exec(attributes)?.[1]?.split(' ').map(Number)
  if (!content || viewBox?.length !== 4) throw new Error('The drawing needs an <svg> with a viewBox')
  return {
    viewBox: viewBox as Drawing['viewBox'],
    content: content
      .replaceAll(/ id="([^"]+)"/g, ` id="${prefix}$1"`)
      .replaceAll(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`)
      .replaceAll(/href="#([^"]+)"/g, `href="#${prefix}$1"`),
  }
}
