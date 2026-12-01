'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { loadingManager } from '@/lib/loading-manager'

function subscribe(callback: () => void) {
  return loadingManager.subscribe(() => {
    callback()
  })
}

function getSnapshot() {
  return loadingManager.isLoading()
}

function getServerSnapshot() {
  return false
}

export function useGlobalLoading(): boolean {
  const [mounted, setMounted] = useState(false)
  const isLoading = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return false
  return isLoading
}

/**
 * Global loader component that renders a sleek top loading progress bar
 * and a floating spinner indicator whenever any API call is in progress.
 * Only hides when ALL concurrent API calls are complete.
 */
export function GlobalLoader() {
  const isLoading = useGlobalLoading()

  if (!isLoading) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading in progress"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {/* Top indeterminate progress bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-red-500/20 overflow-hidden">
        <div className="h-full bg-red-600 animate-[loading-bar_1.5s_infinite_linear] origin-left w-full" />
      </div>

      {/* Subtle floating badge in top-right */}
      <div className="absolute top-4 right-4 flex items-center gap-2 bg-neutral-900/90 text-white backdrop-blur-md px-3 py-1.5 rounded-full shadow-lg border border-neutral-700/50 text-xs font-medium animate-in fade-in zoom-in-95 duration-150">
        <svg
          className="animate-spin h-3.5 w-3.5 text-red-500"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
        <span>Loading...</span>
      </div>
    </div>
  )
}
