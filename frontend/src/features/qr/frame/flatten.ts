/**
 * qr-code-styling paints each color as a rectangle cut by a clip path with one shape per dot.
 * Browsers understand it, but other programs show the whole rectangle. This leaves each color as
 * a single filled path, which also closes the hairlines between dots that touch.
 */
export function flattenClipPaths(svg: SVGElement): void {
  for (const rectangle of svg.querySelectorAll(':scope > rect[clip-path]')) {
    const id = /#([^')]+)/.exec(rectangle.getAttribute('clip-path')!)?.[1]
    const clip = svg.querySelector(`clipPath[id="${id}"]`)
    if (!clip) throw new Error('qr-code-styling changed how it draws')

    const path = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', Array.from(clip.children, toPathData).join(''))
    path.setAttribute('fill', rectangle.getAttribute('fill')!)
    path.setAttribute('fill-rule', 'evenodd')
    rectangle.replaceWith(path)
    clip.remove()
  }
}

function toPathData(shape: Element): string {
  const number = (name: string) => Number(shape.getAttribute(name))
  switch (shape.tagName) {
    case 'rect':
      return `M${number('x')} ${number('y')}h${number('width')}v${number('height')}h${-number('width')}z`
    case 'circle': {
      const r = number('r')
      return `M${number('cx') - r} ${number('cy')}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
    }
    case 'path':
      return turnPath(shape.getAttribute('d')!, shape.getAttribute('transform') ?? '')
    default:
      throw new Error(`qr-code-styling drew a <${shape.tagName}>`)
  }
}

/** Writes a rotated path without its transform. All its arcs are circular, so only the points turn. */
function turnPath(d: string, transform: string): string {
  const [degrees = 0, cx = 0, cy = 0] = numbers(transform)
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
  const turn = (x: number, y: number) => `${round(x * cos - y * sin)} ${round(x * sin + y * cos)}`
  const place = (x: number, y: number) => {
    const [dx, dy] = turn(x - cx, y - cy).split(' ').map(Number) as [number, number]
    return `${round(cx + dx)} ${round(cy + dy)}`
  }

  return d.replaceAll(/([a-z])([^a-z]*)/gi, (_, command: string, values: string) => {
    const [a = 0, b = 0, , large = 0, sweep = 0, x = 0, y = 0] = numbers(values)
    switch (command) {
      case 'M':
        return `M${place(a, b)}`
      case 'm':
        return `m${turn(a, b)}`
      case 'h':
        return `l${turn(a, 0)}`
      case 'v':
        return `l${turn(0, a)}`
      case 'a':
        return `a${a} ${b} 0 ${large} ${sweep} ${turn(x, y)}`
      case 'z':
      case 'Z':
        return 'z'
      default:
        throw new Error(`qr-code-styling drew a path with ${command}`)
    }
  })
}

function numbers(text: string): number[] {
  return (text.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number)
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000
}
