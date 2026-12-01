import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert'
import { loadingManager } from '../lib/loading-manager'
import { apiClient } from '../lib/api-client'

describe('Global Loading Manager', () => {
  beforeEach(() => {
    loadingManager.reset()
  })

  it('initializes with count 0 and not loading', () => {
    assert.strictEqual(loadingManager.getCount(), 0)
    assert.strictEqual(loadingManager.isLoading(), false)
  })

  it('increments and decrements request count correctly', () => {
    loadingManager.startRequest()
    assert.strictEqual(loadingManager.getCount(), 1)
    assert.strictEqual(loadingManager.isLoading(), true)

    loadingManager.startRequest()
    assert.strictEqual(loadingManager.getCount(), 2)
    assert.strictEqual(loadingManager.isLoading(), true)

    loadingManager.stopRequest()
    assert.strictEqual(loadingManager.getCount(), 1)
    assert.strictEqual(loadingManager.isLoading(), true)

    loadingManager.stopRequest()
    assert.strictEqual(loadingManager.getCount(), 0)
    assert.strictEqual(loadingManager.isLoading(), false)
  })

  it('does not drop below 0 when stopRequest is called excessively', () => {
    loadingManager.stopRequest()
    loadingManager.stopRequest()
    assert.strictEqual(loadingManager.getCount(), 0)
    assert.strictEqual(loadingManager.isLoading(), false)
  })

  it('notifies subscribers on state changes', () => {
    const states: number[] = []
    const unsubscribe = loadingManager.subscribe((count) => {
      states.push(count)
    })

    // Initial subscription emits current state (0)
    assert.deepStrictEqual(states, [0])

    loadingManager.startRequest()
    loadingManager.startRequest()
    loadingManager.stopRequest()
    loadingManager.stopRequest()

    assert.deepStrictEqual(states, [0, 1, 2, 1, 0])

    unsubscribe()
    loadingManager.startRequest()
    // Should not receive updates after unsubscribing
    assert.deepStrictEqual(states, [0, 1, 2, 1, 0])
  })

  it('integrates with apiClient to automatically manage loading state on concurrent calls', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'http://api.test.local'
    const originalFetch = globalThis.fetch

    let resolveReq1: (value: Response) => void
    let resolveReq2: (value: Response) => void

    const p1 = new Promise<Response>((res) => {
      resolveReq1 = res
    })
    const p2 = new Promise<Response>((res) => {
      resolveReq2 = res
    })

    let callCount = 0
    globalThis.fetch = (async () => {
      callCount++
      if (callCount === 1) return p1
      return p2
    }) as typeof fetch

    try {
      assert.strictEqual(loadingManager.isLoading(), false)

      // Start 2 concurrent requests
      const req1Promise = apiClient.get('test/1')
      const req2Promise = apiClient.get('test/2')

      // Both should be in-flight
      assert.strictEqual(loadingManager.getCount(), 2)
      assert.strictEqual(loadingManager.isLoading(), true)

      // Resolve the first request
      resolveReq1!(new Response(JSON.stringify({ ok: 1 }), { status: 200 }))
      await req1Promise

      // Still 1 in-flight, so loader is still active
      assert.strictEqual(loadingManager.getCount(), 1)
      assert.strictEqual(loadingManager.isLoading(), true)

      // Resolve the second request
      resolveReq2!(new Response(JSON.stringify({ ok: 2 }), { status: 200 }))
      await req2Promise

      // All requests finished, loader is now stopped
      assert.strictEqual(loadingManager.getCount(), 0)
      assert.strictEqual(loadingManager.isLoading(), false)
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  it('resets loading state properly even if API call fails with error', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'http://api.test.local'
    const originalFetch = globalThis.fetch

    globalThis.fetch = (async () => {
      throw new Error('Connection failed')
    }) as typeof fetch

    try {
      assert.strictEqual(loadingManager.getCount(), 0)
      await assert.rejects(async () => {
        await apiClient.get('test/fail')
      })
      assert.strictEqual(loadingManager.getCount(), 0)
      assert.strictEqual(loadingManager.isLoading(), false)
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})
