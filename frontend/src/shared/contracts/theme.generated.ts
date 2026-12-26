// Generated from contracts/ by scripts/sync-contracts.sh. Do not edit it by hand.

export type Color = string
export type Slug = string

/**
 * Paper, ink, lettering, stickers and QR of a theme. It lives in themes/<id>/v<version>/theme.json, next to its files: textures/, stickers/, tapes/ and font.woff2.
 */
export interface Theme {
  /**
   * Same as the folder of the theme.
   */
  id: string
  /**
   * Published letters keep the version they were made with. To change a theme, copy its folder to the next version.
   */
  version: number
  /**
   * Name shown to people, in Spanish.
   */
  name: string
  paper: {
    color: Color
    /**
     * File in textures/. A transparent tile that repeats over the paper color, drawn for a sheet 360 units wide.
     */
    texture: string
  }
  /**
   * Color of the text. Also the color of the QR when qr.label is null.
   */
  ink: string
  /**
   * Color for small details. Never for text or for the QR.
   */
  accent: string
  /**
   * Family name of the lettering in font.woff2.
   */
  font: string
  /**
   * Files in stickers/, without the extension. All of them are square.
   *
   * @minItems 1
   */
  stickers: [Slug, ...Slug[]]
  /**
   * File in tapes/, without the extension. A tile that repeats along the strip.
   */
  tape: string
  qr: {
    /**
     * Shape of the dots, as qr-code-styling names it.
     */
    dots: 'square' | 'rounded' | 'dots' | 'classy' | 'classy-rounded' | 'extra-rounded'
    /**
     * Shape of the three corner squares, as qr-code-styling names it.
     */
    corners: 'square' | 'dot' | 'extra-rounded'
    /**
     * Sticker in the middle of the QR. One of the stickers of this theme.
     */
    center: string
    /**
     * Edge of the piece of paper that holds the QR.
     */
    frame: 'borde-rasgado' | 'borde-perforado' | 'borde-redondeado'
    /**
     * Light label under the QR, for themes with dark paper. Null when the QR goes straight on the paper.
     */
    label: null | QrLabel
  }
}
export interface QrLabel {
  color: Color
  /**
   * Color of the QR on the label.
   */
  ink: string
}
