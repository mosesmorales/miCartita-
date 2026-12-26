import { describe, expect, it } from 'vitest'

import { amend, commit, createHistory, redo, undo } from './history'

describe('history', () => {
  it('undoes and redoes in order', () => {
    let history = commit(commit(createHistory('a'), 'b'), 'c')

    history = undo(history)
    expect(history.present).toBe('b')
    history = undo(history)
    expect(history.present).toBe('a')
    history = redo(redo(history))
    expect(history.present).toBe('c')
  })

  it('stays put when there is nothing to undo or redo', () => {
    const history = createHistory('a')

    expect(undo(history)).toBe(history)
    expect(redo(history)).toBe(history)
  })

  it('drops the redo steps after a new change', () => {
    const history = commit(undo(commit(createHistory('a'), 'b')), 'c')

    expect(redo(history).present).toBe('c')
    expect(undo(history).present).toBe('a')
  })

  it('merges a burst of the same change into one step', () => {
    let history = createHistory('')
    history = commit(history, 'H', { mergeKey: 'text:1', now: 1000 })
    history = commit(history, 'Ho', { mergeKey: 'text:1', now: 1300 })
    history = commit(history, 'Hol', { mergeKey: 'text:1', now: 1600 })

    expect(history.present).toBe('Hol')
    expect(undo(history).present).toBe('')
  })

  it('starts a new step after a pause, another element or an undo', () => {
    const typed = commit(createHistory(''), 'a', { mergeKey: 'text:1', now: 1000 })

    expect(undo(commit(typed, 'ab', { mergeKey: 'text:1', now: 9000 })).present).toBe('a')
    expect(undo(commit(typed, 'ab', { mergeKey: 'text:2', now: 1100 })).present).toBe('a')

    const redone = redo(undo(typed))
    expect(undo(commit(redone, 'ab', { mergeKey: 'text:1', now: 1100 })).present).toBe('a')
  })

  it('ignores a commit that changes nothing', () => {
    const history = createHistory('a')

    expect(commit(history, 'a')).toBe(history)
  })

  it('completes the last change without adding a step', () => {
    const history = amend(commit(createHistory('a'), 'b'), 'b, measured')

    expect(history.present).toBe('b, measured')
    expect(undo(history).present).toBe('a')
    expect(redo(undo(history)).present).toBe('b, measured')
  })

  it('keeps a bounded number of steps', () => {
    let history = createHistory(0)
    for (let step = 1; step <= 500; step += 1) history = commit(history, step)

    expect(history.past).toHaveLength(100)
    expect(undo(history).present).toBe(499)
  })
})
