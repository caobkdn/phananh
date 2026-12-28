/**
 * Đọc tin nhà thầu nhắn trên Zalo thành danh sách { can, kq, st, d, g, v }.
 * kq: xong | vang | bao (st: vattu, nguyennhan) | tiep | hen | den | '' (chưa rõ, CSKH chọn).
 * hopLe(toa, can) cho biết căn có thật; nay là ngày hôm nay dạng yyyy-mm-dd.
 */
const docTin=(()=>{
 const kd=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 const TAT={ko:'khong',k:'khong',kg:'khong',kh:'khong',hok:'khong',dc:'duoc',r:'roi',chx:'chua',ch:'chua',vt:'vat tu',ntn:'',ng:'nguyen',nn:'nguyen nhan',nvs:'nha ve sinh'};
 const gon=s=>' '+kd(s.toLowerCase()).replace(/[^a-z0-9/]+/g,' ').trim().split(' ').map(t=>TAT[t]??t).join(' ')+' ';
 const them=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
 function ngay(raw,t,nay){
  const thu=new Date(nay).getUTCDay();let m;
  if(/ ngay kia | mot (qua|den|len|lam) /.test(t))return them(nay,2);
  if(/ mai /.test(' '+raw.toLowerCase().replace(/[.,;:!?()]/g,' ')+' '))return them(nay,1);
  if(/ (hom nay|chieu nay|sang nay|toi nay) /.test(t))return nay;
  if(m=/ (?:thu |t)(2|3|4|5|6|7|hai|ba|tu|nam|sau|bay) /.exec(t)){const n={hai:1,ba:2,tu:3,nam:4,sau:5,bay:6}[m[1]]||m[1]-1;return them(nay,(n-thu+7)%7||7)}
  if(/ (chu nhat|cn) /.test(t))return them(nay,(7-thu)%7||7);
  if(m=/ (?:ngay )?(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})? /.exec(t)){const p=n=>String(n).padStart(2,'0');let d=nay.slice(0,4)+'-'+p(m[2])+'-'+p(m[1]);if(d<them(nay,-60))d=(+nay.slice(0,4)+1)+d.slice(4);return isNaN(Date.parse(d))||new Date(d).toISOString().slice(0,10)!=d?'':d}
  return'';
 }
 function buoi(raw,t){
  const m=/ (\d{1,2}) ?(?:h|gio)(?:\d{2})? /.exec(t);let h=m?+m[1]:0;
  if(h){if(h<7||h<12&&/ (chieu|toi) /.test(t)&&/chiều|tối/i.test(raw))h+=12;const g=[[8,'8–10h'],[10,'10–12h'],[12,'12–14h'],[14,'14–16h'],[16,'16–18h'],[18,'18–20h']].filter(x=>h>=x[0]).pop();return g?g[1]:'8–10h'}
  return/ chieu /.test(t)?'Chiều 14–17h':/tối/i.test(raw)?'Tối 17–19h':/sáng/i.test(raw)||/ sang (mai|nay|thu|t\d) /.test(t)&&!/[^\x00-\x7f]/.test(raw)?'Sáng 8–11h':'';
 }
 function kq(raw,nay){
  const t=gon(raw),d=ngay(raw,t,nay),g=buoi(raw,t),co=r=>r.test(t);
  const o=(k,x)=>({kq:k,st:'',d,g,...x});
  if(/vắng/i.test(raw)||co(/ (vang nha|di vang|khong (co )?(ai|nguoi|chu)( nha)?( nao)?( o| mo| nghe| tra loi)?|khong co (o )?nha|khong o nha|khong mo cua|chu nha khong|goi khong (duoc|nghe|bat)|khong (nghe|bat) may|khoa cua ngoai) /))return o('vang');
  if(co(/ (chua|khong) (ro|tim|biet|xac dinh|phat hien)| (tim|kiem tra|xem) (them|lai)? ?nguyen nhan| kiem tra them | theo doi them /))return o('bao',{st:'nguyennhan'});
  const vt=/ (vat tu|vat lieu|linh kien|do thay|hang|gioang|ron|kinh|khoa|voi|gach|keo|son|bom|van|ong|den|thiet bi|phu kien) /,cho=/ (cho|doi|thieu|het|dat|chua co|chua ve|can mua|mua|chua mua|khong co) /;
  if(co(/ (da co|co du|co|ve) (du )?(vat tu|vat lieu|hang|linh kien)| (vat tu|vat lieu|hang|linh kien) (da )?(ve|co|du) /)&&!co(/ (chua|cho|doi|khi nao|bao gio|thieu) /)&&!d)return o('tiep');
  if(co(vt)&&co(cho)&&!co(/ (da|xong|hoan thanh) /)||co(/ (cho|thieu|doi|dat|het|chua co) (vat tu|vat lieu|hang|linh kien) /))return o('bao',{st:'vattu'});
  if(co(/ (dang (den|qua|len|toi|di)|(den|toi) noi roi|tren duong) /)&&/đang (đến|qua|lên|tới|đi)|dang (den|qua|len|toi|di)|nơi|noi|đường|duong/i.test(raw))return o('den');
  const chua=co(/ (chua (xong|sua|lam|duoc|hoan thanh|xu ly|dat)|khong (sua|lam) (duoc|kip)|do dang|con (lai|do)|lam tiep) /);
  if((d||g)&&(chua||co(/ (hen|se|qua|den|len|lam|sua|toi|doi|chuyen|lich) /))&&(chua||!co(/ (da (sua|thay|lam|xu ly)|xong|hoan thanh) /)))return o('hen');
  if(chua)return o('');
  if(co(/ (cho|doi|thieu) /)&&co(/ (xong|da [a-z]+) /))return o('');
  if(co(/ (xong|hoan thanh|hoan tat|da (sua|thay|xu ly|lam|khac phuc|chinh|trat|son|thong|lap|bom|dan|siet|ve sinh)|ok|oke|okie|done|ngon) /))return o('xong');
  return d?o('hen'):o('');
 }
 const viet=(raw,k)=>{const v=raw.replace(/^[\s,.:;–\-+=>]+|[\s,:;–\-+]+$/g,'').replace(/\s+/g,' ');const l=gon(v).trim().split(' ').filter(w=>!/^(xong|roi|da|nhe|nha|a|em|anh|chi|ok|oke|okie|done|can|phong|sua|hoan|thanh|tat|het|va|cskh|bao|cao|oi|ban|minh)$/.test(w));return k=='xong'&&l.length<1?'Đã sửa xong':v?v[0].toUpperCase()+v.slice(1):''};
 return(text,hopLe,nay)=>{
  const ra=[],la=[];let cuoi=null;
  String(text||'').normalize('NFC').split(/\n|;/).forEach(dong=>{
   let s=dong.replace(/^\s*\[[^\]]*\d{1,2}:\d{2}[^\]]*\]\s*([^:]{1,40}:)?/,'').replace(/(?:\+?84|0)\d[\d .]{7,11}\d/g,' ').trim();if(!s||/^\d{1,2}:\d{2}$/.test(s)||/^\[?(hình ảnh|ảnh|sticker|video)\]?$/i.test(s))return;
   // tìm số căn: 0705, 705, 12A05, W4.0705, W4-07-05
   const re=/(^|[^0-9A-Za-z/])(?:W\s?([1-4])\s?[.\-\s]?\s?)?(\d{1,2}[AB]?)([.\-]?)(\d{2}|12[AB])(?=$|[^0-9A-Za-z/])/gi,n=[];let m;
   while(m=re.exec(s)){re.lastIndex=m.index+m[0].length;if(m[4]&&!m[2])continue;let c=(m[3]+m[5]).toUpperCase();if(/^\d{3}$/.test(c))c='0'+c;const toa='W'+(m[2]||'');if(/^\s*(k|đ|d|vnđ|nghìn|ngàn|triệu|cái|m|mm|cm|lít)(?![\p{L}])/iu.test(s.slice(re.lastIndex)))continue;const sai=!hopLe(m[2]?toa:'',c);if(sai&&!(m[2]||/^[01]\d{3}$/.test(m[3]+m[5])||!s.slice(0,m.index+m[1].length).trim()))continue;n.push({sai,toa:m[2]?toa:'',can:c,a:m.index+m[1].length,b:re.lastIndex})}
   if(!n.length){const k=kq(s,nay);if(cuoi&&k.kq&&k.kq==cuoi[0].kq&&!k.d)return;if(cuoi&&(!cuoi[0].kq||!k.kq)){const x=cuoi[0].kq?cuoi[0]:k;cuoi.forEach(o=>{const v=[o.goc,s].filter(Boolean).join('. ');Object.assign(o,{kq:x.kq,st:x.st,d:o.d||k.d,g:o.g||k.g,goc:v,v:viet(v,x.kq)})})}else if(k.kq||s.length>12)la.push(s);return}
   // các căn liền nhau (0705, 0410 và 1208 xong) dùng chung một kết quả
   const nhom=[];n.forEach((c,i)=>{const giua=i?s.slice(n[i-1].b,c.a):'x';if(i&&/^[\s,.+&\-/]*(và|va|với|voi|căn|can)?[\s,.]*(căn|can)?\s*$/i.test(giua))nhom[nhom.length-1].push(c);else nhom.push([c])});
   const dau=s.slice(0,nhom[0][0].a),sau=nhom.map((g,i)=>s.slice(g[g.length-1].b,i+1<nhom.length?nhom[i+1][0].a:s.length)),kd0=kq(dau,nay).kq,kc=kq(sau[sau.length-1],nay).kq;
   const truoc=nhom.length>1&&kd0&&!kc;
   nhom.forEach((g,i)=>{const doan=nhom.length==1?(dau.replace(/(căn|can|phòng|phong|nhà|p\.?)\s*$/i,'')+' '+sau[0]):truoc?(i?sau[i-1]:dau):sau[i],goc=doan.replace(/(^|\s)(căn|can|phòng|phong)\s*$/i,'').trim(),k=kq(goc,nay);g.filter(c=>c.sai).forEach(c=>la.push((c.toa?c.toa+'.':'')+c.can+' '+goc));cuoi=g.filter(c=>!c.sai).map(c=>({toa:c.toa,can:c.can,...k,goc,v:viet(goc,k.kq)}));ra.push(...cuoi);if(!cuoi.length)cuoi=null});
  });
  return{ra:ra.map(({goc,...o})=>o),la};
 };
})();
if(typeof module!='undefined')module.exports=docTin;
