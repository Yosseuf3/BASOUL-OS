import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';
const compiled=ts.transpileModule(readFileSync('app/api/architecture/cad/ingest/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const ID='00000000-0000-0000-0000-000000000001';
function route({authorized=true,project=true,upstream=Response.json({data:{schema:'basoul.cad.v1',layers:[],blocks:[],entities:[]}}),env={CAD_GATEWAY_URL:'https://synthetic.invalid',CAD_GATEWAY_TOKEN:'synthetic-service-token'}}={}){
  const exports={};let authCalls=0,gatewayCalls=0;const filters=[];
  const query={select(){return this},eq(k,v){filters.push([k,v]);return this},async maybeSingle(){return{data:project?{id:ID}:null,error:null}}};
  runInNewContext(compiled,{exports,File,FormData,Response,Uint8Array,AbortSignal,console:{warn(){}},process:{env},fetch:async()=>{gatewayCalls++;return upstream;},require:name=>{
    if(name==='next/server')return{NextResponse:{json:(value,options)=>Response.json(value,options)}};
    if(name.includes('authorized-workspace'))return{authenticatedDatabase:async()=>{authCalls++;return authorized?{database:{from:()=>query},organizationId:ID}:null;}};
    if(name.includes('organizations/context'))return{requestedOrganization:headers=>headers.get('x-yosseuf-organization')};
    throw Error('Unexpected dependency');
  }});return{post:exports.POST,auth:()=>authCalls,gateway:()=>gatewayCalls,filters};
}
function upload(extra={}){const f=new FormData();f.set('projectId',ID);f.set('file',new File(['synthetic CAD'],'a.dxf'));return new Request('https://local.invalid',{method:'POST',headers:{authorization:'Bearer synthetic','x-yosseuf-organization':ID,...extra},body:f});}
test('missing credentials never authenticate or read body',async()=>{for(const headers of [{},{authorization:'Bearer session'},{'x-yosseuf-organization':ID}]){const r=route();const response=await r.post({headers:new Headers(headers),get body(){throw Error('must not read')}});assert.equal(response.status,401);assert.equal(r.auth(),0);}});
test('invalid bearer or inactive/missing membership does not read body',async()=>{for(const reason of ['invalid bearer','nonmember','suspended']){const r=route({authorized:false});const request={headers:new Headers({authorization:'Bearer invalid','x-yosseuf-organization':ID}),get body(){throw Error('unauthorized body read '+reason)}};assert.equal((await r.post(request)).status,401);assert.equal(r.gateway(),0);}});
test('cross tenant project never invokes gateway and filters organization',async()=>{const r=route({project:false});assert.equal((await r.post(upload())).status,404);assert.deepEqual(r.filters,[['id',ID],['organization_id',ID]]);assert.equal(r.gateway(),0);});
test('malformed multipart is sanitized',async()=>{const r=route();const req=new Request('https://local.invalid',{method:'POST',headers:{authorization:'Bearer synthetic','x-yosseuf-organization':ID,'content-type':'multipart/form-data'},body:'bad'});assert.equal((await r.post(req)).status,400);assert.equal(r.gateway(),0);});
test('actual streamed bytes capped without or with deceptive length',async()=>{for(const length of [undefined,'1']){const r=route();let reads=0,cancelled=false;const body=new ReadableStream({pull(c){if(reads>=6){c.close();return;}reads++;c.enqueue(new Uint8Array(1_000_000));},cancel(){cancelled=true;}},{highWaterMark:0});const request=new Request('https://local.invalid',{method:'POST',headers:{authorization:'Bearer synthetic','x-yosseuf-organization':ID,'content-type':'multipart/form-data; boundary=test',...(length?{'content-length':length}:{})},body,duplex:'half'});assert.equal((await r.post(request)).status,413);assert.equal(reads,5);assert.equal(cancelled,true);assert.equal(r.gateway(),0);}});
test('oversized declared length rejects without body reader',async()=>{const r=route();const req={headers:new Headers({authorization:'Bearer synthetic','x-yosseuf-organization':ID,'content-length':'4400001'}),get body(){throw Error('must not read')}};assert.equal((await r.post(req)).status,413);});
test('gateway config requires authentication token',async()=>{const r=route({env:{CAD_GATEWAY_URL:'https://synthetic.invalid'}});assert.equal((await r.post(upload())).status,503);assert.equal(r.gateway(),0);});
test('upstream failure markers never disclosed',async()=>{const r=route({upstream:new Response('SECRET_MARKER /private/customer.dwg',{status:500})});const response=await r.post(upload());assert.equal(response.status,502);assert.deepEqual(await response.json(),{error:'architecture.cad.gateway_failed'});});
test('valid authorized CAD reaches gateway',async()=>{const r=route();const response=await r.post(upload());assert.equal(response.status,200);assert.equal(r.gateway(),1);});

test('per-file limit rejects before gateway invocation',async()=>{const r=route();const f=new FormData();f.set('projectId',ID);f.set('file',new File([new Uint8Array(4*1024*1024+1)],'a.dxf'));const request=new Request('https://local.invalid',{method:'POST',headers:{authorization:'Bearer synthetic','x-yosseuf-organization':ID},body:f});assert.equal((await r.post(request)).status,413);assert.equal(r.gateway(),0);});
test('request abort cancels a pending upload read',async()=>{const r=route();const controller=new AbortController();let cancelled=false;const body=new ReadableStream({cancel(){cancelled=true;}});const request=new Request('https://local.invalid',{method:'POST',headers:{authorization:'Bearer synthetic','x-yosseuf-organization':ID,'content-type':'multipart/form-data; boundary=test'},body,duplex:'half',signal:controller.signal});const pending=r.post(request);setTimeout(()=>controller.abort(),20);assert.equal((await pending).status,400);assert.equal(cancelled,true);assert.equal(r.gateway(),0);});
