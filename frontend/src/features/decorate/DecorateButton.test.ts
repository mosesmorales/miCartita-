import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { exampleLetters, type Letter, type LetterElement } from '@/shared/contracts'
import { getTheme } from '@/shared/themes'
import DecorateButton from './DecorateButton.vue'
import { isOrnament } from './decorate'

const [example] = exampleLetters as [Letter]
const { theme } = getTheme(example.theme.id, example.theme.version)
const byHand = example.elements.filter((element) => !isOrnament(element))
const plain: Letter = { ...example, elements: byHand }

function mountWith(letter: Letter) {
  const wrapper = mount(DecorateButton, { props: { letter, theme } })
  const emitted = () => (wrapper.emitted('decorate') ?? []).map(([list]) => list as LetterElement[])
  return { wrapper, button: wrapper.get('button'), emitted }
}

it('decorates the letter and then offers to try again', async () => {
  const { wrapper, button, emitted } = mountWith(plain)
  expect(button.text()).toBe('Decórala por mí')

  await button.trigger('click')
  const [first] = emitted() as [LetterElement[]]
  await wrapper.setProps({ letter: { ...plain, elements: first } })
  expect(button.text()).toBe('Probar de nuevo')

  await button.trigger('click')
  const [, second] = emitted() as [LetterElement[], LetterElement[]]
  expect(second).not.toEqual(first)
  for (const elements of [first, second]) {
    expect(elements.some(isOrnament)).toBe(true)
    expect(elements.filter((element) => !isOrnament(element))).toEqual(byHand)
  }
})

it('adds more ornaments when asked for a very decorated letter', async () => {
  const { wrapper, button, emitted } = mountWith({
    ...plain,
    elements: plain.elements.filter(({ type }) => type === 'text'),
  })

  for (const intensity of ['simple', 'lavish']) {
    await wrapper.get(`input[value=${intensity}]`).setValue()
    await button.trigger('click')
  }

  const [simple, lavish] = emitted().map((elements) => elements.filter(isOrnament).length)
  expect(lavish).toBeGreaterThan(simple!)
})

it('says so when there is no room, and leaves the letter as it was', async () => {
  const [anyText] = byHand.filter(({ type }) => type === 'text') as [LetterElement]
  const full = { ...anyText, x: 0.5, y: 0.5, width: 1, height: 1 }
  const { wrapper, button, emitted } = mountWith({ ...plain, elements: [full] })

  await button.trigger('click')

  expect(emitted()).toEqual([])
  expect(wrapper.get('[role=status]').text()).toContain('No hay espacio libre')

  await wrapper.setProps({ letter: plain })
  expect(wrapper.get('[role=status]').text()).toBe('')
})
