import assert from 'node:assert/strict'
import test from 'node:test'
import { takeClock, takeSeconds } from '../src/takeTime'

test('a running attempt counts full elapsed seconds from the actual start, even across missed timer ticks', () => {
  assert.equal(takeSeconds(1400, 1400, 180), 0)
  assert.equal(takeSeconds(1400, 2399, 180), 0)
  assert.equal(takeSeconds(1400, 2400, 180), 1)
  assert.equal(takeSeconds(1400, 121399, 180), 119)
  assert.equal(takeSeconds(1400, 121400, 180), 120)
  assert.equal(takeSeconds(1400, 200000, 180), 180)
})

test('the final duration rounds to the closest second and respects the per-task hard stop', () => {
  assert.equal(takeSeconds(0, 400, 180, true), 1)
  assert.equal(takeSeconds(0, 23499, 45, true), 23)
  assert.equal(takeSeconds(0, 23500, 45, true), 24)
  assert.equal(takeSeconds(0, 44998, 45, true), 45)
  assert.equal(takeSeconds(0, 55000, 45, true), 45)
  assert.equal(takeSeconds(0, 181000, 180, true), 180)
})

test('the visible timer uses minutes with two-digit seconds', () => {
  assert.deepEqual([0, 9, 45, 59, 60, 119, 120, 180].map(takeClock),
    ['0:00', '0:09', '0:45', '0:59', '1:00', '1:59', '2:00', '3:00'])
})
