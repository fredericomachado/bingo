import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

beforeEach(() => {
  // Absent in the tests that run without a browser environment.
  globalThis.localStorage?.clear()
})

afterEach(() => {
  cleanup()
})
