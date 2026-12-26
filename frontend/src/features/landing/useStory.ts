import { onScopeDispose, readonly, ref, type Ref } from 'vue'

/**
 * Everything that the letter goes through, in order, and how long it takes to get there from the
 * one before. Scrolling back undoes it in the same order.
 */
const POSES = [
  { name: 'blank', ms: 0 },
  { name: 'written', ms: 200 },
  { name: 'decorated', ms: 100 },
  { name: 'folded', ms: 700 },
  { name: 'inside', ms: 520 },
  { name: 'sealed', ms: 620 },
  { name: 'delivered', ms: 100 },
] as const

export type Pose = (typeof POSES)[number]['name']

/** Takes the letter to a pose through all the ones in between, without skipping any. */
export function useStory(calm: boolean): { pose: Readonly<Ref<Pose>>; goTo: (target: Pose) => void } {
  const pose = ref<Pose>('blank')
  let target = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const current = () => POSES.findIndex(({ name }) => name === pose.value)

  function advance() {
    timer = undefined
    const from = current()
    if (from === target) return
    const to = from + Math.sign(target - from)
    pose.value = POSES[to]!.name
    // What was just started has to end before the next thing moves.
    timer = setTimeout(advance, POSES[Math.max(from, to)]!.ms)
  }

  function goTo(name: Pose) {
    target = POSES.findIndex((pose) => pose.name === name)
    if (calm) pose.value = name
    else if (timer === undefined) advance()
  }

  onScopeDispose(() => clearTimeout(timer))
  return { pose: readonly(pose), goTo }
}
