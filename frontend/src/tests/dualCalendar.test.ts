import { describe, expect, it } from 'vitest'
import { formatDual } from '../utils/dualCalendar'

describe('dual calendar', () => {
  it('matches the backend examples', () => {
    expect(formatDual(new Date('2024-10-24T09:00:00Z'))).toBe('Oct 24, 2024 · Tikimt 14, 2017')
    expect(formatDual(new Date('2026-09-11T09:00:00Z'))).toBe('Sep 11, 2026 · Meskerem 1, 2019')
  })
})
