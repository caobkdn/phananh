// Giả lập Google Apps Script để chạy Code.gs trong Node.
const fs=require('fs'),vm=require('vm');
module.exports=(tep,gio0)=>{
 const vao=v=>typeof v=='string'&&v[0]=="'"?v.slice(1):typeof v=='string'&&v[0]=='='?'#CÔNG THỨC#':v;
 let lech=0;const goc=Date;class Ngay extends goc{constructor(...a){a.length?super(...a):super(goc.now()+lech)}static now(){return goc.now()+lech}}
 const bang={},prop={},cache={},files={},log=[],trig=[];let khoa=0,nf=0;
 class Sheet{constructor(n){this.n=n;this.r=[]}getLastRow(){return this.r.length}appendRow(a){this.r.push(a.map(vao));return this}setFrozenRows(){return this}setFrozenColumns(){return this}
  getDataRange(){return this.getRange(1,1,this.r.length,Math.max(...this.r.map(x=>x.length)))}
  getRange(r,c,nr=1,nc=1){const s=this,o={getValues:()=>Array.from({length:nr},(_,i)=>Array.from({length:nc},(_,j)=>s.r[r-1+i]?.[c-1+j]??'')),setValues:v=>{if(v.length!=nr||v.some(x=>x.length!=nc))throw new Error('Sai kích thước vùng');v.forEach((x,i)=>x.forEach((y,j)=>{(s.r[r-1+i]??=[])[c-1+j]=vao(y)}));return o},setValue:v=>o.setValues([[v]])};
   o.getDisplayValues=()=>o.getValues().map(x=>x.map(String));for(const k of['setFontWeight','setBackground','setWrap'])o[k]=()=>o;return o}}
 const file=id=>({getSheetByName:n=>bang[id]?.[n]||null,insertSheet:n=>(bang[id][n]=new Sheet(n)),getId:()=>id});
 const env={Date:Ngay,console,Logger:{log:x=>log.push(x)},
  SpreadsheetApp:{getActive:()=>null,create:()=>{bang.BH={};return file('BH')},openById:id=>{if(!bang[id])throw new Error('không có');return file(id)},flush(){}},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>prop[k]??null,setProperty:(k,v)=>{prop[k]=String(v)}})},
  CacheService:{getScriptCache:()=>({get:k=>cache[k]??null,put:(k,v)=>{cache[k]=v},remove:k=>{delete cache[k]}})},
  LockService:{getScriptLock:()=>({waitLock(){if(khoa)throw new Error('khóa');khoa=1},releaseLock(){khoa=0}})},
  ScriptApp:{getProjectTriggers:()=>trig,newTrigger:f=>{const b={timeBased:()=>b,everyDays:()=>b,atHour:()=>b,inTimezone:()=>b,create:()=>trig.push({getHandlerFunction:()=>f})};return b}},
  DriveApp:{getFilesByName:()=>{let n=bang.THE?1:0;return{hasNext:()=>n>0,next:()=>{n--;return{getMimeType:()=>'application/vnd.google-apps.spreadsheet',getId:()=>'THE'}}}},createFolder:()=>({getId:()=>'F',createFile:b=>{const id='A'+ ++nf;files[id]=b;return{getId:()=>id}}}),getFolderById:()=>env.DriveApp.createFolder(),getFileById:id=>({getBlob:()=>({getContentType:()=>files[id].t,getBytes:()=>files[id].b})})},
  Utilities:{computeHmacSha256Signature:(v,k)=>[...require('crypto').createHmac('sha256',k).update(v).digest()].map(x=>x>127?x-256:x),getUuid:()=>require('crypto').randomUUID(),base64Decode:s=>Buffer.from(s,'base64'),base64Encode:b=>Buffer.from(b).toString('base64'),newBlob:(b,t,n)=>({b,t,n}),formatDate:(d,tz,f)=>{const x=new goc(+d+252e5).toISOString();return f.replace('yyyy',x.slice(0,4)).replace('MM',x.slice(5,7)).replace('dd',x.slice(8,10)).replace('HH',x.slice(11,13)).replace('mm',x.slice(14,16))}},
  ContentService:{createTextOutput:s=>({s,setMimeType(){return this}}),MimeType:{JSON:1}}};
 bang.THE={'Kho thẻ':new Sheet('Kho thẻ')};bang.THE['Kho thẻ'].r=[['Tòa','Số thẻ','Tình trạng','Căn','Tên chủ nhà'],['W4','40123','Đã cấp','0705','Người mẫu'],['W4','40124','Trống','0706',''],['W4','40200','Đã cấp','12A05','Người mẫu 2']];
 vm.createContext(env);for(const t of tep)vm.runInContext(fs.readFileSync(t,'utf8'),env);
 return{env,bang,prop,cache,files,log,trig,tua:n=>{lech+=n*864e5},post:(fn,...args)=>JSON.parse(env.doPost({postData:{contents:JSON.stringify({fn,args})}}).s),chay:c=>vm.runInContext(c,env)};
};
