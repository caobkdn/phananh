const docTin=require('../doc-tin.js');
const T='01 02 03 04 05 06 07 08 09 10 11 12 12A 12B 15'.split(' '),S='01 02 03 04 05 06 07 08 09 10'.split(' ');
const hop=(t,c)=>(!t||t=='W4')&&T.some(x=>c.startsWith(x)&&S.includes(c.slice(x.length)));
const nay='2026-12-29';   // thứ Ba
const ca=[
['0705 xong','0705 xong'],['705 xong rồi nhé','0705 xong'],['Căn 0705 ok','0705 xong'],['W4.0705 đã thay gioăng','0705 xong'],['W4-07-05 done','0705 xong'],
['0705, 0410 và 1208 xong','0705 xong|0410 xong|1208 xong'],['0705 xong, 0410 vắng nhà','0705 xong|0410 vang'],['Xong 0705, vắng nhà 0410','0705 xong|0410 vang'],
['0410 chờ vật tư thứ 6','0410 bao vattu 2027-01-01'],['0410 thiếu ron, mai có hàng','0410 bao vattu 2026-12-30'],['0410 đang đặt kính','0410 bao vattu'],
['12A05 ko có ai ở nhà','12A05 vang'],['1208 gọi không nghe máy','1208 vang'],['1208 chủ nhà k mở cửa','1208 vang'],
['0309 chưa rõ nguyên nhân, cần kiểm tra thêm','0309 bao nguyennhan'],['0309 chưa tìm ra chỗ rò','0309 bao nguyennhan'],
['0310 mai qua làm','0310 hen 2026-12-30'],['0310 hẹn chiều thứ 5','0310 hen 2026-12-31 Chiều 14–17h'],['0310 9h sáng mai lên','0310 hen 2026-12-30 8–10h'],['0310 dời sang 5/1','0310 hen 2027-01-05'],['0310 14h30 chiều nay qua','0310 hen 2026-12-29 14–16h'],
['0401 chưa xong','0401 ?'],['0401 chưa xong, mai làm tiếp','0401 hen 2026-12-30'],['0401 đã có vật tư','0401 tiep'],['0401 hàng về rồi','0401 tiep'],['0401 anh em đang lên','0401 den'],
['0705 hết 150k tiền ron, xong rồi','0705 xong'],['Căn 0705 cư dân 0905123456 xong','0705 xong'],
['0705\nxong rồi anh','0705 xong'],['[29/12/2026 9:15] Anh Tuấn TM: 0705 xong\n[29/12/2026 9:16] Anh Tuấn TM: [Hình ảnh]\n[29/12/2026 10:00] Anh Tuấn TM: 0410 vắng','0705 xong|0410 vang'],
['Xong rồi nhé anh ơi',''],['9905 xong',''],['0705 thay 2 vòi 1208 xong','0705 ?|1208 xong'],['0405 sơn lại lan can xong','0405 xong'],['0406 đã làm chìa khóa mới','0406 xong'],['1505 tường thấm mái, chưa làm được','1505 ?'],['CĂN 0705 XONG','0705 xong'],['0705 xong 0410 xong','0705 xong|0410 xong'],
['0207: cửa xệ đã chỉnh, cửa WC chờ đặt cửa mới','0207 ?'],
];
let sai=0;for(const[t,m]of ca){const r=docTin(t,hop,nay).ra.map(o=>[o.can,o.kq||'?',o.st,o.d,o.g].filter(Boolean).join(' ')).join('|');if(r!==m){sai++;console.log('LỖI',JSON.stringify(t),'\n   ra :',r,'\n   cần:',m)}}
console.log(`Đọc tin: ${ca.length-sai} đạt, ${sai} lỗi`);
if(process.env.XEM)console.log(JSON.stringify(docTin('0705 đã thay gioăng, thử nước ok\nxong rồi nhé\n1208 xong',hop,nay)));
{const a=docTin('0406 xong\n0999 xong\n0101 xong',hop,nay),b=docTin('0406 xong, 0999 vắng nhà',hop,nay),k=a.ra.length==2&&/0999/.test(a.la.join())&&b.ra.length==1&&b.ra[0].kq=='xong'&&/0999/.test(b.la.join());console.log(k?'  đạt  Số căn không có thật được báo riêng, không lẫn vào căn khác':'  LỖI  số căn sai '+JSON.stringify([a,b]));if(!k)sai++}
process.exitCode=sai?1:0;
