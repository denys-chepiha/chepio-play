// Core
import assert from 'node:assert/strict'
import test from 'node:test'
// Services
import { makeSample } from '../src/fieldAudio.js'

test('rotor and surf loop continuously and the sidearm and soft steps have distinct audible transients', () => {
  for (const name of ['rotor', 'surf']) {
    const data = makeSample(name)
    assert.ok(data.length > 96000)
    assert.ok(Math.abs(data[0] - data.at(-1)) < .002)
    assert.ok(data.some(value => Math.abs(value) > .25))
  }
  const energy = name => {
    const data = makeSample(name)
    assert.ok(data[0] === 0 && data.at(-1) === 0)
    return Math.sqrt(data.reduce((sum,value) => sum + value*value,0) / data.length)
  }
  const rifle = energy('rifle'), pistol = energy('pistol'), step = energy('step')
  assert.ok(rifle > pistol*1.3 && pistol > .015 && step > .015)
  assert.ok(energy('crawl') < step)
})
