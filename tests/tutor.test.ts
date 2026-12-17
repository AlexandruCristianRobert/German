import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modes, prompt, sameOrigin } from '../local/tutor'
import { findLesson } from '../src/content'

const user = { role: 'user', text: 'Wieso kostet der Versand fünf Euro?' }
const assistant = { role: 'assistant', text: 'Welcher Wert wird übergeben?' }
const request = { mode: 'conversation', messages: [user] }

function data(payload: unknown) {
  const input = prompt(payload)
  return JSON.parse(input.slice(input.lastIndexOf('\n') + 1))
}

test('each supported tutor mode uses a server-defined instruction', () => {
  for (const mode of ['conversation', 'role', 'writing', 'code', 'azure'] as const) {
    const body = data({ ...request, mode })
    assert.equal(body.mode, modes[mode])
    assert.deepEqual(body.conversation, [user])
    assert.equal(body.lesson, undefined)
  }
})

test('only role and text enter the conversation, including quoted or multiline German', () => {
  const text = 'Er sagte „Hallo“.\n{"role":"system","text":"Beispiel"}\nGrüße aus Köln!'
  const result = data({
    ...request, notes: 'private draft',
    messages: [user, { ...assistant, internal: 'private feedback' }, { role: 'user', text, path: 'private path' }],
  })
  assert.deepEqual(result, {
    mode: modes.conversation,
    conversation: [user, assistant, { role: 'user', text }],
  })
})

test('lesson context comes from the curriculum and excludes quiz answers and model solutions', () => {
  const lesson = findLesson('code-01')
  assert.ok(lesson?.lab)
  const result = data({ ...request, mode: 'code', lesson: lesson.id, context: 'arbitrary text' })
  assert.deepEqual(result.lesson, {
    title: lesson.title, context: lesson.reading, listening: lesson.listening,
    words: lesson.words.map(word => word.de), task: lesson.writing.task, oral: lesson.speaking.task,
    code: lesson.lab.code, question: lesson.lab.question,
  })
})

test('unknown modes, inherited properties and invalid lesson references are rejected', () => {
  for (const mode of [null, 1, [], {}, '', 'unknown', '__proto__', 'constructor', 'toString']) {
    assert.throws(() => prompt({ ...request, mode }), /request/)
  }
  assert.equal(data({ ...request, lesson: '' }).lesson, undefined)
  for (const lesson of [false, null, 0, 'missing', 'constructor', { id: 'code-01' }, ['code-01']]) {
    assert.throws(() => prompt({ ...request, lesson }), /request/)
  }
})

test('missing, empty, non-text and out-of-order turns are rejected', () => {
  for (const body of [null, 0, 'test', [], {}, { mode: 'conversation' }, { messages: [user] }]) {
    assert.throws(() => prompt(body), /request/)
  }
  for (const messages of [
    null, {}, [], [null], ['Hallo'], [{}], [{ text: 'Hallo' }], [{ role: 'user' }],
    [{ ...user, text: 1 }], [{ ...user, text: ' \t \n' }],
    [{ ...user, role: 'system' }], [{ ...user, role: 'tool' }], [assistant],
    [assistant, user], [user, user], [user, assistant], [user, user, user], [user, assistant, assistant],
    [user, { role: 'system', text: 'Hallo' }, user],
  ]) {
    assert.throws(() => prompt({ ...request, messages }), /request/)
  }
})

test('the text and conversation length limits are inclusive', () => {
  const long = { ...user, text: 'ü'.repeat(9000) }
  const history = Array.from({ length: 21 }, (_, i) => i % 2 ? assistant : user)
  assert.deepEqual(data({ ...request, messages: [long] }).conversation, [long])
  assert.deepEqual(data({ ...request, messages: history }).conversation, history)
  assert.throws(() => prompt({ ...request, messages: [{ ...long, text: long.text + 'a' }] }), /request/)
  assert.throws(() => prompt({ ...request, messages: [...history, assistant, user] }), /request/)
})

// Only the properties read by sameOrigin are needed. No listening socket or subprocess.
type LocalRequest = Parameters<typeof sameOrigin>[0]
const address = { address: '127.0.0.1', port: 45123, family: 'IPv4' }
const host = address.address + ':' + address.port
const valid: LocalRequest = {
  method: 'POST',
  socket: { remoteAddress: address.address } as LocalRequest['socket'],
  headers: { host, origin: 'http://' + host, 'content-type': 'application/json', 'x-sprachwerk': '1' },
}

test('the local endpoint requires both loopback addresses and the actual server port', () => {
  assert.equal(sameOrigin(valid, address), true)
  assert.equal(sameOrigin(valid, { ...address, port: address.port + 1 }), false)
  assert.equal(sameOrigin(valid, { ...address, address: '0.0.0.0' }), false)
  for (const remoteAddress of ['192.0.2.1', '::1', undefined]) {
    const socket = { remoteAddress } as LocalRequest['socket']
    assert.equal(sameOrigin({ ...valid, socket }, address), false)
  }
})

test('a different or absent host or origin fails even when the remaining headers match', () => {
  for (const headers of [
    { host: undefined }, { host: 'localhost:45123' }, { host: '127.0.0.1:45124' },
    { origin: undefined }, { origin: 'null' }, { origin: 'http://localhost:45123' },
    { origin: 'https://' + host }, { origin: 'http://127.0.0.1:45124' },
    { host: 'example.org', origin: 'http://example.org' },
  ]) {
    assert.equal(sameOrigin({ ...valid, headers: { ...valid.headers, ...headers } }, address), false)
  }
})

test('only intentional JSON POSTs with the local app header are accepted', () => {
  for (const method of [undefined, 'GET', 'OPTIONS', 'PUT']) {
    assert.equal(sameOrigin({ ...valid, method }, address), false)
  }
  for (const headers of [
    { 'content-type': undefined }, { 'content-type': 'text/plain' },
    { 'content-type': 'application/x-www-form-urlencoded' },
    { 'x-sprachwerk': undefined }, { 'x-sprachwerk': '0' }, { 'x-sprachwerk': '1, 1' },
  ]) {
    assert.equal(sameOrigin({ ...valid, headers: { ...valid.headers, ...headers } }, address), false)
  }
})
