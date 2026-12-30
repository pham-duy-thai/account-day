import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {randomUUID} from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import WebSocket from 'ws'

const host='thaipham.vannv.online'
const origin='https://'+host
const db=new PrismaClient()
const email=randomUUID()+'@example.test'
function post(fields,source=origin,cookie='',target=host,path='/api'){
  return new Promise((resolve,reject)=>{
    const payload=new URLSearchParams(fields).toString()
    const req=http.request({hostname:'127.0.0.1',port:3000,method:'POST',path,
      headers:{Host:target,Origin:source,'X-Love':'1',Cookie:cookie,'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(payload)}},res=>{
        let body=''
        res.on('data',c=>body+=c)
        res.on('end',()=>resolve({status:res.statusCode,cookie:res.headers['set-cookie']?.[0],body}))
      })
    req.on('error',reject)
    req.end(payload)
  })
}
test('Mô phỏng proxy HTTPS của tên miền trên loopback',async t=>{
 const second=randomUUID()+'@example.test'
 t.after(async()=>{
  const accounts=await db.user.findMany({where:{email:{in:[email,second]}}})
  await db.couple.deleteMany({where:{id:{in:accounts.map(x=>x.coupleId)}}})
  await db.$disconnect()
 })
 const data={op:'register',email,password:randomUUID()}
 assert.equal((await post(data,'http://localhost:3000')).status,403)
 assert.equal((await post(data,origin,'','unrelated.invalid')).status,403)
 const first=await post(data)
 assert.equal(first.status,200)
 assert.match(first.cookie,/; Secure/i)
 assert.match(first.cookie,/; HttpOnly/i)
 const cookie=first.cookie.split(';')[0]
 const invite=JSON.parse((await post({op:'invite'},origin,cookie)).body).code
 assert.equal((await post({...data,email:second,invite})).status,200)
 assert.equal((await post({a:'x'},origin,cookie,host,'/chat-file')).status,415)
 assert.equal((await post({a:'x'},'https://example.invalid',cookie,host,'/chat-file')).status,403)
 await new Promise((resolve,reject)=>{
  const ws=new WebSocket('ws://127.0.0.1:3000/chat',{headers:{Host:host,Origin:origin,Cookie:cookie},handshakeTimeout:4000})
  ws.on('error',reject)
  ws.on('message',raw=>{if(JSON.parse(raw).type==='history'){ws.close();resolve()}})
 })
})
