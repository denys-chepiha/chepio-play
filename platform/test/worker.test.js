// Core
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
// Domain
import { byteRange } from '../byteRange.js'

const template = await readFile(new URL('../worker.js',import.meta.url),'utf8')
const scope = 'https://chepio.test/collection/'
const pack = revision => 'chepio-play:' + scope + ':' + revision
const url = file => new URL(file,scope).href

function browser() {
  const stores = new Map()
  const state = { windows:[], revision:'', missing:null }
  const caches = {
    keys:async () => [...stores.keys()],
    delete:async name => stores.delete(name),
    match:async (key,options) => stores.get(options.cacheName)?.get(String(key))?.clone(),
    async open(name) {
      if (!stores.has(name)) stores.set(name,new Map())
      const entries = stores.get(name)
      return {
        match:async key => entries.get(String(key))?.clone(),
        put:async (key,response) => entries.set(String(key),response),
        async addAll(requests) {
          if (requests.some(request => request.url === state.missing)) throw new Error('Download failed')
          for (const request of requests) entries.set(request.url,new Response(state.revision))
        }
      }
    }
  }
  function worker(revision) {
    state.revision = revision
    const listeners = new Map()
    let activatedEarly = false
    const files = ['index.html','games/hospital/index.html','art.webp','assets/'+revision+'.js']
    const self = {
      registration:{scope},
      clients:{matchAll:async () => state.windows, claim:async () => {}},
      skipWaiting:async () => { activatedEarly = true },
      addEventListener:(type,fn) => listeners.set(type,fn)
    }
    runInNewContext(template.replace('__LIBRARY_FILES__',JSON.stringify(files)).replace('__LIBRARY_REVISION__',revision),
      {self,caches,URL,Request,Response,byteRange,fetch:async () => new Response('network')})
    return {
      lifecycle(type) {
        let task
        listeners.get(type)({waitUntil:promise => { task = promise }})
        return task
      },
      async response(file,clientId,mode='same-origin',headers={}) {
        let task
        listeners.get('fetch')({request:{url:url(file),method:'GET',mode,headers:new Headers(headers)},clientId,respondWith:promise => { task = promise }})
        return task || new Response('network')
      },
      async read(file,clientId,mode) {
        return (await this.response(file,clientId,mode)).text()
      },
      get activatedEarly() { return activatedEarly }
    }
  }
  return {state,caches,worker}
}

test('new navigations get the new pack while a legacy shift keeps its own assets across worker restarts',async () => {
  const {state,caches,worker} = browser()
  const old = await caches.open(pack('old'))
  await old.put(url('art.webp'),new Response('old'))
  await old.put(url('assets/old.js'),new Response('old code'))
  await caches.open(pack('superseded-waiting'))
  state.windows = [{id:'shift',url:url('games/hospital/')}]
  const next = worker('next')
  await next.lifecycle('install')
  assert.ok(next.activatedEarly)
  await next.lifecycle('activate')
  assert.equal(await next.read('games/hospital/?visit=2','shift','navigate'),'next')
  assert.equal(await next.read('art.webp','new-window'),'next')
  assert.equal(await worker('next').read('art.webp','shift'),'old')
  assert.equal(await next.read('assets/old.js','shift'),'old code')
  assert.equal(await next.read('update/','shift','navigate'),'network')
  assert.ok(!(await caches.keys()).includes(pack('superseded-waiting')))

  state.windows = [{id:'new-window',url:url('index.html')}]
  const later = worker('later')
  await later.lifecycle('install')
  await later.lifecycle('activate')
  assert.equal(await later.read('art.webp','new-window'),'next')
  assert.ok(!(await caches.keys()).includes(pack('old')))
})

test('an incomplete download cannot displace the installed playable pack',async () => {
  const {state,caches,worker} = browser()
  const playable = worker('playable')
  await playable.lifecycle('install')
  await playable.lifecycle('activate')
  state.missing = url('art.webp')
  const broken = worker('broken')
  await assert.rejects(broken.lifecycle('install'),/Download failed/)
  assert.equal(broken.activatedEarly,false)
  assert.ok(!(await caches.keys()).includes(pack('broken')))
  assert.equal(await playable.read('games/hospital/','','navigate'),'playable')
})

test('native audio can request the beginning, tail or remainder of an offline asset',async () => {
  const {worker}=browser()
  const sw=worker('abcdef')
  await sw.lifecycle('install')
  await sw.lifecycle('activate')
  for(const [range,bytes,span] of [['0-1','ab','0-1'],['-2','ef','4-5'],['2-','cdef','2-5'],['3-12','def','3-5']]){
    const reply=await sw.response('art.webp','','same-origin',{Range:'bytes='+range})
    assert.equal(reply.status,206)
    assert.equal(reply.headers.get('Content-Range'),'bytes '+span+'/6')
    assert.equal(await reply.text(),bytes)
  }
  const missing=await sw.response('art.webp','','same-origin',{Range:'bytes=8-'})
  assert.equal(missing.status,416)
})

test('a document cached through a directory redirect reopens as an offline navigation', async () => {
  const { caches, worker } = browser()
  const sw = worker('directory')
  await sw.lifecycle('install')
  const cache = await caches.open(pack('directory'))
  await cache.put(url('games/hospital/index.html'), {
    clone: () => ({ redirected: true, body: 'playable page', status: 200, statusText: 'OK', headers: { 'Content-Type': 'text/html' } })
  })
  const response = await sw.response('games/hospital/', '', 'navigate')
  assert.equal(response.redirected, false)
  assert.equal(response.headers.get('Content-Type'), 'text/html')
  assert.equal(await response.text(), 'playable page')
})
