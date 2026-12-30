const fs=require('node:fs')
const path=require('node:path')
const {spawn}=require('node:child_process')
const {pipeline}=require('node:stream/promises')
const {randomBytes,createCipheriv,createDecipheriv}=require('node:crypto')
const {once}=require('node:events')
require('@next/env').loadEnvConfig(process.cwd())
const dir=path.resolve(process.env.BACKUP_DIR||'.local/backups')
function key(){
 const secret=Buffer.from(process.env.BACKUP_KEY||'','base64url')
 if(secret.length!==32)throw Error('Thiếu BACKUP_KEY')
 return secret
}
async function backup(){
 const secret=key()
 const db=new URL(process.env.DATABASE_URL)
 const exe=process.env.PG_DUMP||'pg_dump'
 const nonce=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',secret,nonce)
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const file=path.join(dir,'love-'+new Date().toISOString().replace(/:/g,'-')+'.enc')
 const tmp=file+'.part'
 fs.writeFileSync(tmp,nonce,{mode:0o600,flag:'wx'})
 const child=spawn(exe,['-Fc','--no-password','--no-owner','-h',db.hostname,'-p',db.port||'5432','-U',decodeURIComponent(db.username),decodeURIComponent(db.pathname.slice(1))],{windowsHide:true,env:{...process.env,PGPASSWORD:decodeURIComponent(db.password),PGSSLMODE:db.searchParams.get('sslmode')||'prefer'},stdio:['ignore','pipe','inherit']})
 try{
 const [[code]]=await Promise.all([once(child,'close'),pipeline(child.stdout,cipher,fs.createWriteStream(tmp,{flags:'a'}))])
 if(code!==0)throw Error('pg_dump thất bại')
 fs.appendFileSync(tmp,cipher.getAuthTag())
 fs.renameSync(tmp,file)
 console.log('Đã sao lưu',file)
 }catch(e){child.kill();throw e}
}
async function decrypt(input,out){
 const n=fs.statSync(input).size
 const fd=fs.openSync(input,'r')
 const nonce=Buffer.alloc(12),tag=Buffer.alloc(16)
 try{fs.readSync(fd,nonce,0,12,0);fs.readSync(fd,tag,0,16,n-16)}finally{fs.closeSync(fd)}
 const cipher=createDecipheriv('aes-256-gcm',key(),nonce)
 cipher.setAuthTag(tag)
 if(fs.existsSync(out))throw Error('Tệp đích đã tồn tại')
 const tmp=out+'.'+randomBytes(10).toString('hex')
 try{
 await pipeline(fs.createReadStream(input,{start:12,end:n-17}),cipher,fs.createWriteStream(tmp,{flags:'wx',mode:0o600}))
 fs.renameSync(tmp,out)
 }catch(e){fs.rmSync(tmp,{force:true});throw e}
}
function schedule(){
 if(process.env.AUTO_BACKUP!=='1')return
 let running=false
 const check=async()=>{
 if(running)return
 running=true
 try{
 const prefix='love-'+new Date().toISOString().slice(0,10)
 if(!fs.existsSync(dir)||!fs.readdirSync(dir).some(n=>n.startsWith(prefix)&&n.endsWith('.enc')))await backup()
 }catch(e){console.error('Lỗi sao lưu:',e.message)}
 finally{running=false}
 }
 check()
 setInterval(check,3600000).unref()
}
if(require.main===module){
 const [op,file,out]=process.argv.slice(2)
 if(op==='init'){
 if(!process.env.BACKUP_KEY)fs.appendFileSync('.env','\nBACKUP_KEY='+randomBytes(32).toString('base64url')+'\n')
 }else (op==='decrypt'?decrypt(file,out):backup()).catch(e=>{console.error(e.message);process.exitCode=1})
}
module.exports={schedule}
