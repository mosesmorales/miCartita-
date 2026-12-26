import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { StorageError } from '../storage/errors'
import { createAutosave, type SaveState } from './autosave'

function setup(save = vi.fn<(value: string) => Promise<void>>().mockResolvedValue()) {
  const states: SaveState[] = []
  const autosave = createAutosave<string>({
    save,
    onState: (state) => states.push(state),
    delayMs: 1000,
    retryDelaysMs: [2000, 5000],
  })
  return { autosave, save, states, last: () => states.at(-1) }
}

describe('autosave', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('waits for a pause and saves only the latest value', async () => {
    const { autosave, save, states } = setup()

    autosave.schedule('H')
    await vi.advanceTimersByTimeAsync(600)
    autosave.schedule('Hola')
    await vi.advanceTimersByTimeAsync(999)
    expect(save).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(save.mock.calls).toEqual([['Hola']])
    expect(states.map((state) => state.status)).toEqual(['pending', 'pending', 'saving', 'saved'])
  })

  it('never has two saves in flight and finishes on the latest value', async () => {
    const finish: (() => void)[] = []
    const { autosave, save, last } = setup(
      vi.fn(() => new Promise<void>((resolve) => finish.push(resolve))),
    )

    autosave.schedule('one')
    await vi.advanceTimersByTimeAsync(1000)
    autosave.schedule('two')
    await vi.advanceTimersByTimeAsync(5000)
    expect(save).toHaveBeenCalledTimes(1)

    finish[0]?.()
    await vi.advanceTimersByTimeAsync(0)
    expect(last()?.status).toBe('pending')

    await vi.advanceTimersByTimeAsync(1000)
    finish[1]?.()
    await vi.advanceTimersByTimeAsync(0)
    expect(save.mock.calls.map(([value]) => value)).toEqual(['one', 'two'])
    expect(last()?.status).toBe('saved')
  })

  it('retries on its own while offline and saves what was written meanwhile', async () => {
    const save = vi
      .fn<(value: string) => Promise<void>>()
      .mockRejectedValueOnce(new StorageError('offline'))
      .mockRejectedValueOnce(new StorageError('offline'))
      .mockResolvedValue()
    const { autosave, last } = setup(save)

    autosave.schedule('one')
    await vi.advanceTimersByTimeAsync(1000)
    expect(last()).toMatchObject({ status: 'failed', error: { kind: 'offline' } })

    autosave.schedule('two')
    expect(last()?.status).toBe('failed')
    await vi.advanceTimersByTimeAsync(2000)
    await vi.advanceTimersByTimeAsync(5000)

    expect(save.mock.calls.map(([value]) => value)).toEqual(['one', 'two', 'two'])
    expect(last()?.status).toBe('saved')
  })

  it('retries at once when the connection comes back', async () => {
    const save = vi
      .fn<(value: string) => Promise<void>>()
      .mockRejectedValueOnce(new StorageError('offline'))
      .mockResolvedValue()
    const { autosave, last } = setup(save)

    autosave.schedule('one')
    await vi.advanceTimersByTimeAsync(1000)
    autosave.retry()
    await vi.advanceTimersByTimeAsync(0)

    expect(save).toHaveBeenCalledTimes(2)
    expect(last()?.status).toBe('saved')
  })

  it('does not insist when only the author can fix it, but tries after a change', async () => {
    const save = vi
      .fn<(value: string) => Promise<void>>()
      .mockRejectedValueOnce(new StorageError('rejected'))
      .mockResolvedValue()
    const { autosave, last } = setup(save)

    autosave.schedule('one')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(save).toHaveBeenCalledTimes(1)

    autosave.schedule('two')
    await vi.advanceTimersByTimeAsync(1000)
    expect(last()?.status).toBe('saved')
  })

  it('tries after a change also when the rejection came from a retry', async () => {
    const save = vi
      .fn<(value: string) => Promise<void>>()
      .mockRejectedValueOnce(new StorageError('unavailable'))
      .mockRejectedValueOnce(new StorageError('rejected'))
      .mockResolvedValue()
    const { autosave, last } = setup(save)

    autosave.schedule('one')
    await vi.advanceTimersByTimeAsync(1000)
    await vi.advanceTimersByTimeAsync(2000)
    expect(last()).toMatchObject({ status: 'failed', error: { kind: 'rejected' } })

    autosave.schedule('two')
    await vi.advanceTimersByTimeAsync(1000)
    expect(save.mock.calls.map(([value]) => value)).toEqual(['one', 'one', 'two'])
    expect(last()?.status).toBe('saved')
  })

  it('saves what changed while the rejected save was on its way', async () => {
    let reject: (error: StorageError) => void = () => undefined
    const save = vi
      .fn<(value: string) => Promise<void>>()
      .mockImplementationOnce(() => new Promise((_, fail) => (reject = fail)))
      .mockResolvedValue()
    const { autosave, last } = setup(save)

    autosave.schedule('one')
    await vi.advanceTimersByTimeAsync(1000)
    autosave.schedule('two')
    reject(new StorageError('rejected'))
    await vi.advanceTimersByTimeAsync(1000)

    expect(save.mock.calls.map(([value]) => value)).toEqual(['one', 'two'])
    expect(last()?.status).toBe('saved')
  })

  it('flushes right away and reports a failure to the caller', async () => {
    const save = vi
      .fn<(value: string) => Promise<void>>()
      .mockResolvedValueOnce()
      .mockRejectedValueOnce(new Error('boom'))
    const { autosave } = setup(save)

    autosave.schedule('one')
    await autosave.flush()
    expect(save).toHaveBeenCalledTimes(1)

    autosave.schedule('two')
    await expect(autosave.flush()).rejects.toMatchObject({ kind: 'unavailable' })
  })

  it('stops after being disposed', async () => {
    const { autosave, save } = setup()

    autosave.schedule('one')
    autosave.dispose()
    await vi.advanceTimersByTimeAsync(60_000)

    expect(save).not.toHaveBeenCalled()
  })
})
