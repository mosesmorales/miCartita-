import type { ExtensionFunction } from 'qr-code-styling'
import type { Theme } from '@/shared/contracts'
import { PAPER_BAND, type QrLayout, UNIT } from '../layout'
import type { QrColors } from '../rules'
import type { ThemeArt } from '../theme-art'
import { compose, type Placement, type Strip } from './composition'
import { edgePath, roundedEdge } from './edges'
import { flattenClipPaths } from './flatten'
import { inlineDrawing, parseSvg } from './svg'

/** How large the texture is drawn, in modules per unit of its file. */
const TEXTURE_SCALE = 0.2
/** At full strength, the darkest fibers of the kraft paper leave the QR with less contrast than it needs. */
const TEXTURE_OPACITY = 0.7

export interface FrameInput {
  art: ThemeArt
  colors: QrColors
  layout: QrLayout
  /** Decides how the paper is torn. */
  seed: string
  decorated: boolean
}

/** Puts the piece of paper of the theme behind the QR and its stickers around it. */
export function createFrame(input: FrameInput): ExtensionFunction {
  return (svg) => {
    const { view, printMm } = input.layout
    const viewBox = [view.x, view.y, view.width, view.height].map((length) => length * UNIT)
    svg.setAttribute('viewBox', viewBox.join(' '))
    svg.setAttribute('width', `${printMm.width}mm`)
    svg.setAttribute('height', `${printMm.height}mm`)

    flattenClipPaths(svg)
    const background = svg.querySelector(':scope > path')!
    const center = svg.querySelector(':scope > image')

    const [definitions, behind, over] = parseSvg(drawFrame(input), svg.ownerDocument).children
    svg.prepend(definitions!, behind!)
    background.after(over!)
    center?.replaceWith(parseSvg(drawCenter(input, center), svg.ownerDocument))
  }
}

/** Three elements: the definitions, what goes behind the QR and what goes over its background. */
function drawFrame(input: FrameInput): string {
  const { definitions, behind, over } = input.decorated ? drawDecorated(input) : drawPlain(input)
  const inModules = `transform="scale(${UNIT})"`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg"><defs>${definitions.join('')}</defs>` +
    `<g ${inModules}>${behind.join('')}${drawLabel(input)}</g><g ${inModules}>${over.join('')}</g></svg>`
  )
}

function drawDecorated({ art, colors, layout, seed }: FrameInput) {
  const { theme } = art
  const { clean, phraseRoom } = layout
  const { stickers, tape } = compose(theme, clean, clean + phraseRoom)
  const edge = edgePath(theme.qr.frame, around(layout, PAPER_BAND), seed)
  const texture = `fill="url(#paper)" opacity="${TEXTURE_OPACITY}"`

  const definitions = [
    definePattern('paper', art.texture, `translate(-9 -13) scale(${TEXTURE_SCALE})`),
    ...[...new Set(stickers.map(({ sticker }) => sticker))].map((id) => {
      const { viewBox, content } = inlineDrawing(art.stickers[id]!, `${id}-`)
      return `<symbol id="${id}" viewBox="${viewBox.join(' ')}">${content}</symbol>`
    }),
  ]
  const behind = [drawPaper(theme, edge), `<path d="${edge}" ${texture}/>`]
  if (theme.qr.frame !== 'borde-rasgado') behind.push(drawLine(theme, layout))
  if (tape) {
    definitions.push(definePattern('tape', art.tape, `scale(${tape.width / drawingHeight(art.tape)})`))
    behind.push(drawTape(tape))
  }
  behind.push(...stickers.map(drawSticker))

  const over: string[] = []
  if (!theme.qr.label) over.push(`<rect width="${clean}" height="${clean}" ${texture}/>`)
  if (theme.qr.dots === 'dots') over.push(drawAlignmentMark(layout, colors.dots))
  return { definitions, behind, over }
}

/**
 * Just the paper and its line. The line stays because jsQR takes the kraft color next to a white
 * page for dark, and needs it to see where the light paper starts.
 */
function drawPlain({ art: { theme }, layout }: FrameInput) {
  const edge = roundedEdge(around(layout, PAPER_BAND), 1)
  return { definitions: [], behind: [drawPaper(theme, edge), drawLine(theme, layout)], over: [] }
}

/** It has a faint outline, because light paper would get lost on a white page. */
function drawPaper({ paper, ink }: Theme, edge: string): string {
  return `<path d="${edge}" fill="${paper.color}" stroke="${ink}" stroke-opacity=".3" stroke-width=".12"/>`
}

/** It covers the clean margin and a bit more, so that its round corners stay out of it. */
function drawLabel({ art, colors, layout }: FrameInput): string {
  if (!art.theme.qr.label) return ''
  const side = layout.clean + 2
  return `<path d="${roundedEdge({ x: -1, y: -1, width: side, height: side }, 3)}" fill="${colors.background}"/>`
}

/**
 * Readers straighten the photo with the small square near the bottom right corner. Made of loose
 * dots it falls apart in a large image, so a solid ring goes under them.
 */
function drawAlignmentMark({ modules }: QrLayout, color: string): string {
  const start = modules - 5
  const ring =
    roundedEdge({ x: start, y: start, width: 5, height: 5 }, 0.5) +
    roundedEdge({ x: start + 1, y: start + 1, width: 3, height: 3 }, 0.3)
  return `<path d="${ring}" fill="${color}" fill-rule="evenodd"/>`
}

/** The thin printed line inside the edge of the paper. */
function drawLine(theme: Theme, layout: QrLayout): string {
  const [color, radius] = theme.qr.frame === 'borde-redondeado' ? [theme.accent, 3.4] : [theme.ink, 0.6]
  const line = roundedEdge(around(layout, 2.7), radius)
  return `<path d="${line}" fill="none" stroke="${color}" stroke-width=".22" stroke-opacity=".7"/>`
}

function drawSticker({ sticker, x, y, size, rotation }: Placement): string {
  return (
    `<use href="#${sticker}" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" ` +
    `transform="rotate(${rotation} ${x} ${y})"/>`
  )
}

/** A strip whose two ends were cut with a zigzag blade. */
function drawTape({ x, y, length, width, rotation }: Strip): string {
  const teeth = 5
  const half = width / teeth / 2
  const down = `l-.35 ${half}l.35 ${half}`.repeat(teeth)
  const up = `l.35 ${-half}l-.35 ${-half}`.repeat(teeth)
  return (
    `<path d="M0 0h${length}${down}h${-length}${up}z" fill="url(#tape)" ` +
    `transform="rotate(${rotation} ${x} ${y}) translate(${x - length / 2} ${y - width / 2})"/>`
  )
}

/**
 * The library leaves the center sticker as an <image>. Many programs do not open an SVG inside
 * another one, and Safari paints it late, so the drawing itself takes its place.
 */
function drawCenter({ art }: FrameInput, image: Element): string {
  const { viewBox, content } = inlineDrawing(art.stickers[art.theme.qr.center]!, 'center-')
  const place = ['x', 'y', 'width', 'height'].map((side) => `${side}="${parseFloat(image.getAttribute(side)!)}"`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(' ')}" ${place.join(' ')}>${content}</svg>`
}

function definePattern(id: string, source: string, transform: string): string {
  const { viewBox, content } = inlineDrawing(source, `${id}-`)
  return (
    `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${viewBox[2]}" height="${viewBox[3]}" ` +
    `patternTransform="${transform}">${content}</pattern>`
  )
}

function drawingHeight(source: string): number {
  return inlineDrawing(source, '').viewBox[3]
}

/** A box this far from the clean margin and from the room for the phrase, in modules. */
function around({ clean, phraseRoom }: QrLayout, gap: number) {
  return { x: -gap, y: -gap, width: clean + 2 * gap, height: clean + phraseRoom + 2 * gap }
}
