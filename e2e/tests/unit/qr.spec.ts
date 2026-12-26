import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'
import { readQrFromPng } from '../../support/qr.ts'

const SAMPLE_URL = 'https://micartita.vercel.app/c/AbCdEfGhIjKl'
const sample = readFileSync(new URL('../../fixtures/qr-sample.png', import.meta.url))

test('reads the link of a QR drawn with the theme ink', () => {
  expect(readQrFromPng(sample)).toBe(SAMPLE_URL)
})

test('reads a QR whose background is transparent', () => {
  const image = PNG.sync.read(sample)
  for (let i = 0; i < image.data.length; i += 4) {
    if (image.data[i]! > 200) {
      image.data.fill(0, i, i + 4)
    }
  }
  expect(readQrFromPng(PNG.sync.write(image))).toBe(SAMPLE_URL)
})

test('returns null when the image has no QR', () => {
  const blank = new PNG({ width: 120, height: 120 })
  blank.data.fill(255)
  expect(readQrFromPng(PNG.sync.write(blank))).toBeNull()
})
