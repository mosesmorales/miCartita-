import { shallowRef, watchEffect, type Ref } from 'vue'

/** Width of the sheet that the textures are drawn for. See paper.texture in theme.schema.json. */
const TEXTURE_SHEET_WIDTH = 360

/**
 * Width of a texture tile as a share of the sheet, so that the paper grows together with what is
 * written on it. Each texture has its own size, and only the loaded image knows it.
 */
export function useTextureSize(textureUrl: () => string): Ref<string | undefined> {
  const size = shallowRef<string>()
  watchEffect((onCleanup) => {
    const tile = new Image()
    tile.onload = () => {
      size.value = `${(tile.naturalWidth / TEXTURE_SHEET_WIDTH) * 100}%`
    }
    onCleanup(() => {
      tile.onload = null
    })
    tile.src = textureUrl()
  })
  return size
}
