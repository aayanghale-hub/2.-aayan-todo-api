import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../src/database.js';
export function runSuite(makeServer) {
  test('CRUD, filtering, validation, persistence and safe failure', async t => {
    const dir = mkdtempSync(join(tmpdir(), 'todo-'));
    const file = join(dir, 'tasks.sqlite');
    let store = openDatabase(file), server, base;
    const start = async () => {
      server = makeServer(store);
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
      base = 'http://127.0.0.1:'+server.address().port+'/api/tasks';
    };
    const stop = () => new Promise(resolve => server.close(resolve));
    const request = async (method, path='', body) => {
      const r = await fetch(base+path, { method, ...(body === undefined ? {} : {headers:{'Content-Type':'application/json'},body: typeof body === 'string' ? body : JSON.stringify(body)}) });
      return { status:r.status, body: r.status === 204 ? null : await r.json(), location:r.headers.get('location') };
    };
    await start();
    let id;
    try {
      await t.test('POST invalid titles and malformed JSON -> 400', async () => {
        for (const body of [{},{title:' '},{title:'x'.repeat(101)},{title:42},'{broken']) assert.equal((await request('POST','',body)).status,400);
      });
      await t.test('POST -> 201 with trimmed title, defaults, UUID, timestamps', async () => {
        const r = await request('POST','',{title:'  Prepare report  ',dueDate:'2027-01-20T10:00:00Z'});
        assert.equal(r.status,201); id=r.body.id; assert.match(id,/^[\da-f-]{36}$/); assert.equal(r.body.title,'Prepare report'); assert.equal(r.body.isCompleted,false); assert.equal(r.location,'/api/tasks/'+id); assert.ok(r.body.createdAt && r.body.updatedAt); assert.equal(r.body.dueDate,'2027-01-20T10:00:00.000Z');
      });
      await t.test('GET all and GET one -> 200; unknown ID -> 404', async () => {
        assert.equal((await request('GET')).body.length,1); assert.equal((await request('GET','/'+id)).body.id,id); assert.equal((await request('GET','/missing')).status,404);
      });
      await t.test('PATCH validation and update -> 400 / 200 / 404', async () => {
        for (const body of [{},{isCompleted:'true'},{id:'x'},{dueDate:'2027-02-30T00:00:00Z'}]) assert.equal((await request('PATCH','/'+id,body)).status,400);
        const r=await request('PATCH','/'+id,{isCompleted:true,description:'Reviewed'}); assert.equal(r.status,200); assert.equal(r.body.isCompleted,true); assert.equal(r.body.title,'Prepare report'); assert.equal((await request('PATCH','/missing',{title:'x'})).status,404);
      });
      await t.test('GET completed filter -> 200; invalid filter -> 400', async () => {
        assert.equal((await request('GET','?completed=true')).body.length,1); assert.equal((await request('GET','?completed=false')).body.length,0); assert.equal((await request('GET','?completed=yes')).status,400);
      });
      await t.test('Persistence after closing and reopening database', async () => {
        await stop(); store.close(); store=openDatabase(file); await start(); assert.equal((await request('GET','/'+id)).body.isCompleted,true);
      });
      await t.test('DELETE -> 204 then GET/DELETE -> 404', async () => {
        assert.equal((await request('DELETE','/'+id)).status,204); assert.equal((await request('GET','/'+id)).status,404); assert.equal((await request('DELETE','/'+id)).status,404);
      });
      await t.test('Closed database -> sanitized 500 JSON', async () => {
        store.close(); const r=await request('GET'); assert.equal(r.status,500); assert.deepEqual(r.body,{error:'Internal server error'});
      });
    } finally { await stop(); try { store.close(); } catch {} rmSync(dir,{recursive:true,force:true}); }
  });
}
