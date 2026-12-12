import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {handler} from './journal-handler.mjs';
const listen=async server=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));return `http://127.0.0.1:${server.address().port}`};
const close=server=>new Promise(r=>server.close(r));
test('robots advertises sitemap without blocking public rendering APIs',async()=>{
 const server=createServer(handler);const base=await listen(server);
 try{
 const res=await fetch(base+'/robots.txt');assert.equal(res.status,200);
 const text=await res.text();assert.match(text,/Sitemap: https:\/\/sinemagic.blog\/sitemap.xml/);
 assert.match(text,/Disallow: \/admin/);assert.doesNotMatch(text,/Disallow: \/api\/\s*$/m);
 }finally{await close(server);}
});
test('sitemap returns retryable 503 instead of empty XML when storage fails',async()=>{
 const storage=createServer((req,res)=>res.writeHead(500).end());
 const prev={url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SECRET_KEY};
 process.env.SUPABASE_URL=await listen(storage);process.env.SUPABASE_SECRET_KEY='test';
 const server=createServer(handler);const base=await listen(server);
 try{const res=await fetch(base+'/sitemap.xml');assert.equal(res.status,503);assert.equal(res.headers.get('cache-control'),'no-store');}
 finally{await close(server);await close(storage);for(const [k,v] of [['SUPABASE_URL',prev.url],['SUPABASE_SECRET_KEY',prev.key]]){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
});
test('sitemap serves canonical XML with published free articles from paginated storage',async()=>{
 let calls=0;
 const storage=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 assert.equal(url.pathname,'/rest/v1/journal_articles');
 assert.equal(url.searchParams.get('published'),'eq.true');
 assert.equal(url.searchParams.get('paid'),'eq.false');
 assert.equal(url.searchParams.get('select'),'id,updated_at,created_at');
 const offset=Number(url.searchParams.get('offset'));
 calls++;
 const rows=offset===0?Array.from({length:500},(_,i)=>({id:`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`,updated_at:'2026-12-09T08:00:00Z'})):[{id:'feb5e7f3-2692-4ed5-aa06-2fac56663c30',updated_at:'invalid',created_at:'2026-12-08T10:00:00Z'}];
 res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(rows));
 });
 const previous={url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SECRET_KEY};
 process.env.SUPABASE_URL=await listen(storage);process.env.SUPABASE_SECRET_KEY='test-only';
 const server=createServer(handler);const base=await listen(server);
 try{
 const response=await fetch(base+'/sitemap.xml');assert.equal(response.status,200);
 assert.match(response.headers.get('content-type'),/application\/xml/);
 const xml=await response.text();
 assert.match(xml,/<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
 assert.match(xml,/<loc>https:\/\/sinemagic.blog\/<\/loc>/);
 assert.match(xml,/<loc>https:\/\/sinemagic.blog\/articles\/feb5e7f3-2692-4ed5-aa06-2fac56663c30<\/loc>/);
 assert.match(xml,/<lastmod>2026-12-08T10:00:00.000Z<\/lastmod>/);
 assert.doesNotMatch(xml,/invalid|test-only|localhost/);
 assert.equal(calls,2);assert.equal((xml.match(/<loc>/g)||[]).length,503);
 }finally{await close(server);await close(storage);for(const [k,v] of [['SUPABASE_URL',previous.url],['SUPABASE_SECRET_KEY',previous.key]]){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
});
