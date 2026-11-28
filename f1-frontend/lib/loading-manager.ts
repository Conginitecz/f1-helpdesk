/**
 * Loading Manager for tracking active API calls.
 * Implements a pub/sub counter so any React hook or UI component
 * can observe when background requests are in progress.
 */

type Listener = (count: number) => void

let activeRequests = 0
const listeners = new Set<Listener>()

function notify(): void {
  for (const listener of listeners) {
    try {
      listener(activeRequests)
    } catch (e) {
      console.error('Error in loading state listener:', e)
    }
  }
}

export const loadingManager = {
  /** Increment the active API call count. */
  startRequest(): void {
    activeRequests += 1
    notify()
  },

  /** Decrement the active API call count (stops loader when reaching 0). */
  stopRequest(): void {
    activeRequests = Math.max(0, activeRequests - 1)
    notify()
  },

  /** Reset active requests (useful for tests or hard resets). */
  reset(): void {
    activeRequests = 0
    notify()
  },

  /** Get current number of in-flight requests. */
  getCount(): number {
    return activeRequests
  },

  /** Returns true if there is at least one active request. */
  isLoading(): boolean {
    return activeRequests > 0
  },

  /** Subscribe to changes in active requests count. Returns unsubscribe function. */
  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    listener(activeRequests) // Immediately emit current state
    return () => {
      listeners.delete(listener)
    }
  },
}
