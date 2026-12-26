// Generated from contracts/ by scripts/sync-contracts.sh. Do not edit it by hand.

export type Slug = string
export type LetterElement = TextElement | StickerElement | TapeElement | PhotoElement
/**
 * Center of the element. 0 is the left or top edge of the sheet and 1 the right or bottom edge.
 */
export type Position = number
/**
 * Width as a fraction of the width of the sheet, or height as a fraction of its height, before turning.
 */
export type Size = number
/**
 * Clockwise degrees around the center of the element.
 */
export type Rotation = number
/**
 * True while the automatic decoration owns the element, so that trying again never touches what was placed by hand.
 */
export type Auto = boolean

/**
 * What a letter says and how it is arranged. Positions and sizes are fractions of the sheet, so it looks the same on a phone and on a laptop.
 */
export interface Letter {
  /**
   * Version of this format. A published letter never changes, so a future format has to tell them apart.
   */
  schemaVersion: 1
  theme: {
    id: Slug
    version: number
  }
  /**
   * Height of the sheet divided by its width. A long letter is a taller sheet.
   */
  sheetRatio: number
  /**
   * Painted in this order, so the last one is on top. Screen readers follow it too, so the texts go in reading order.
   *
   * @maxItems 200
   */
  elements: LetterElement[]
}
export interface TextElement {
  type: 'text'
  x: Position
  y: Position
  width: Size
  height: Size
  rotation: Rotation
  /**
   * Plain text with line breaks. It is never read as HTML.
   */
  text: string
  /**
   * Fraction of the width of the sheet. The minimum gives 16 px once the sheet is 356 px wide, which is what a 390 px phone leaves with a small margin.
   */
  fontSize: number
  /**
   * Left when missing.
   */
  align?: 'left' | 'center' | 'right'
}
export interface StickerElement {
  type: 'sticker'
  x: Position
  y: Position
  width: Size
  height: Size
  rotation: Rotation
  /**
   * One of the stickers of the theme.
   */
  sticker: string
  auto?: Auto
}
/**
 * A strip of the tape of the theme. The width is its length.
 */
export interface TapeElement {
  type: 'tape'
  x: Position
  y: Position
  width: Size
  height: Size
  rotation: Rotation
  auto?: Auto
}
/**
 * An instant photo. The size includes its white frame, and the picture is cropped to fill it.
 */
export interface PhotoElement {
  type: 'photo'
  x: Position
  y: Position
  width: Size
  height: Size
  rotation: Rotation
  /**
   * Id that the API gave to the photo, a UUID.
   */
  photoId: string
  /**
   * Handwritten line on the white frame.
   */
  caption?: string
  /**
   * What the photo shows, for people who use a screen reader.
   */
  alt?: string
}
