import assert from 'node:assert/strict'
import test from 'node:test'
import {age, duration, resetsAt, used} from '../dist/domain/limits.js'

const MINUTE = 60_000
const now = Date.parse('2026-01-10T12:00:00Z')
const limit = {utilization: 22.6, resets_at: '2026-01-10T14:00:00Z'}

test('what is used is a whole percent, until the reset', () => {
  assert.equal(used(limit, now), 23)
  assert.equal(used(limit, now + 121 * MINUTE), 0)
  assert.equal(used({utilization: null, resets_at: null}, now), 0)
  assert.equal(used({utilization: 5, resets_at: null}, now), 5)
})

test('a reset that has passed or was never set is none', () => {
  assert.equal(resetsAt(limit, now), now + 120 * MINUTE)
  assert.equal(resetsAt(limit, now + 120 * MINUTE), null)
  assert.equal(resetsAt({utilization: 0, resets_at: null}, now), null)
  assert.equal(resetsAt(undefined, now), null)
})

test('time left is told in the two units that matter', () => {
  assert.equal(duration(0), '0 min')
  assert.equal(duration(59 * MINUTE + 1), '1 h 0 min')
  assert.equal(duration(125 * MINUTE), '2 h 5 min')
  assert.equal(duration(1440 * MINUTE), '1 d 0 h')
  assert.equal(duration((3 * 1440 + 250) * MINUTE), '3 d 4 h')
})

test('the age of the numbers', () => {
  assert.equal(age(20_000), 'Updated just now')
  assert.equal(age(7.9 * MINUTE), 'Updated 7 min ago')
})
