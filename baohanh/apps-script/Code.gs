/**
 * PHIẾU BẢO HÀNH CĂN HỘ – WEST SKY
 * Máy chủ Google Apps Script. Dữ liệu nằm trong một Google Sheet do hàm caiDat tự tạo.
 * Cách cài: xem HUONG-DAN-CAI-DAT.md.
 *
 * Mỗi bên có một khóa riêng trong trang tính "Liên kết". Cư dân dùng khóa riêng của từng lượt gửi.
 * Máy chủ chỉ trả cho mỗi bên phần dữ liệu bên đó được xem.
 */

const TZ = 'Asia/Ho_Chi_Minh', NGAY = 864e5;
const TEN_SHEET = 'Bảo hành căn hộ West Sky', TEN_SHEET_THE = 'Đăng ký thẻ cư dân West Sky';
const SH = { P: 'Phiếu', LK: 'Liên kết', CH: 'Cấu hình', NK: 'Nhật ký' };
const COT = ['Mã phiếu', 'Mã căn', 'Số lần bảo hành', 'Ngày tiếp nhận', 'Nội dung bảo hành', 'Thời gian bảo hành', 'Kết quả',
  'Ngày hoàn thành', 'Cảnh báo', 'Ghi chú', 'Theo dõi', 'Hạng mục', 'Nhà thầu', 'Họ tên', 'Số Zalo', 'Vật tư, chi phí', 'Dữ liệu (không sửa)'];
const C_DL = COT.length;
const HM = ['Nước, vòi', 'Điện, đèn', 'Cửa, khóa', 'Thấm, ẩm mốc', 'Gạch, sơn, nứt', 'Khác'];
const NT_MAC_DINH = [1, 1, 1, 0, 0, 0];   // nhà thầu gợi ý theo hạng mục, kỹ thuật đổi được khi kiểm tra
const LY = ['Đã hết hạn bảo hành', 'Hư hỏng do cư dân tự sửa', 'Thuộc khu vực công cộng', 'Chưa đủ thông tin, cần gửi lại'];
const RANH = ['Buổi sáng', 'Buổi chiều', 'Sau 17h', 'Cuối tuần', 'Chưa rõ'];
const CA = ['Sáng 8–11h', 'Chiều 14–17h', 'Tối 17–19h'], GIO = ['8–10h', '10–12h', '12–14h', '14–16h', '16–18h', '18–20h'];
const MAX_BAO = { vattu: 7, nguyennhan: 3 }, TOI_DA = 4;
const KHEN = 4;   // số ý chấm nhanh kèm sao: giờ giấc, vệ sinh, thái độ, chất lượng
const XONG = ['dong', 'im', 'tuchoi', 'xongcu'];
const TEN_TT = { moi: 'Chờ CSKH tiếp nhận', kt: 'Chờ kỹ thuật kiểm tra', tc: 'Chờ CSKH trả lời', chuyen: 'Chờ cư dân chọn buổi', goi: 'Nhà thầu cần gọi chốt giờ',
  chot: 'Đã chốt lịch', vattu: 'Chờ vật tư', nguyennhan: 'Đang tìm nguyên nhân', xong: 'Chờ cư dân nghiệm thu', dong: 'Hoàn thành', im: 'Đóng do không phản hồi',
  tuchoi: 'Từ chối bảo hành', vuong: 'Chờ kiểm tra chung', cu: 'Đang xử lý', xongcu: 'Hoàn thành' };
const AI_GIU = { moi: 'CSKH', tc: 'CSKH', vuong: 'CSKH', cu: 'CSKH', kt: 'Kỹ thuật', chuyen: 'Cư dân', xong: 'Cư dân', goi: 'Nhà thầu', chot: 'Nhà thầu', vattu: 'Nhà thầu', nguyennhan: 'Nhà thầu' };
const TANG = { W1: '02 03 04 05 06 07 08 09 10 11 12 12A 12B 15', W2: '02 03 04 05 06 07 08 09 10 11 12 12A 14 15', W3: '02 03 04 05 06 07 08 09 10 11 12 12A 14 15', W4: '01 02 03 04 05 06 07 08 09 10 11 12 12A 12B 15' };
const SO = { W1: '01 02 03 04 05 06 07 08 09 10 11 12 12A 12B 15', W2: '01 02 03 04 05 06 07 08 09 10 11 12 12A', W3: '01 02 03 04 05 06 07 08 09 10 11 12 12A', W4: '01 02 03 04 05 06 07 08 09 10' };

/* ======================= CỔNG VÀO ======================= */

const CONG_KHAI = { boot: boot, gui: gui, traCuu: traCuu, tai: tai, lam: lam, anh: layAnh };

function doPost(e) {
  let out;
  try {
    const q = JSON.parse(e && e.postData && e.postData.contents || '{}');
    if (!Object.prototype.hasOwnProperty.call(CONG_KHAI, q.fn)) throw new Error('Yêu cầu không hợp lệ.');
    out = { ok: true, data: CONG_KHAI[q.fn].apply(null, Array.isArray(q.args) ? q.args : []) };
  } catch (err) { out = { ok: false, error: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('Máy chủ phiếu bảo hành căn hộ West Sky đang chạy.'); }

/* ======================= CÀI ĐẶT ======================= */

/** Chạy một lần: tạo Sheet, khóa từng bên, tìm Sheet thẻ cư dân, đặt lịch chạy hằng ngày. Chạy lại không mất dữ liệu. */
function caiDat() {
  const pr = PropertiesService.getScriptProperties();
  if (!pr.getProperty('SHEET_ID')) {
    const co = SpreadsheetApp.getActive();
    pr.setProperty('SHEET_ID', (co || SpreadsheetApp.create(TEN_SHEET)).getId());
  }
  const ss = bangTinh();
  taoSheet(ss, SH.P, COT).setFrozenColumns(2);
  taoSheet(ss, SH.NK, ['Thời gian', 'Mã phiếu', 'Bên', 'Nội dung']);
  const ch = taoSheet(ss, SH.CH, ['Khóa', 'Giá trị']);
  if (ch.getLastRow() < 2) [['Tòa đang mở', 'W4'], ['Hotline', ''], ['Link trang', 'https://caobkdn.github.io/phananh/baohanh.html'], ['ID Sheet thẻ cư dân', '']].forEach(r => ch.appendRow(r));
  const lk = taoSheet(ss, SH.LK, ['Bên', 'Tên', 'Khóa (không gửi nhầm)', 'Link', 'Buổi nhận sửa']);
  if (lk.getLastRow() < 2) [['CSKH', 'CSKH'], ['KT', 'Kỹ thuật tòa nhà'], ['NT', 'Cotana (xây dựng)'], ['NT', 'Thương Mại (MEP)'], ['NT', 'Bắc Trung Nam (PCCC)']].forEach(r => lk.appendRow(r));
  capKhoa();
  if (!cauHinh()['ID Sheet thẻ cư dân']) {
    const f = DriveApp.getFilesByName(TEN_SHEET_THE);
    while (f.hasNext()) { const x = f.next(); if (x.getMimeType() === 'application/vnd.google-apps.spreadsheet') { datCauHinh('ID Sheet thẻ cư dân', x.getId()); break; } }
  }
  thuMucAnh();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'hangNgay')) ScriptApp.newTrigger('hangNgay').timeBased().everyDays(1).atHour(6).inTimezone(TZ).create();
  Logger.log('Đã cài xong. Mở Sheet: https://docs.google.com/spreadsheets/d/' + pr.getProperty('SHEET_ID') + '/edit (link từng bên ở trang tính "Liên kết").');
  Logger.log(cauHinh()['ID Sheet thẻ cư dân'] ? 'Đã nối danh sách thẻ cư dân.' : 'CHƯA tìm thấy Sheet "' + TEN_SHEET_THE + '": dán ID vào trang tính Cấu hình, nếu không cư dân không tự gửi được.');
}

/** Điền khóa và link cho dòng còn trống trong "Liên kết". Đổi khóa: xóa ô Khóa của bên đó rồi chạy lại hàm này. */
function capKhoa() {
  const s = sheet(SH.LK), v = s.getRange(2, 1, s.getLastRow() - 1, 5).getValues(), trang = cauHinh()['Link trang'];
  v.forEach((r, i) => {
    if (!r[0]) return;
    const k = String(r[2] || '') || khoaMoi();
    s.getRange(i + 2, 3, 1, 2).setValues([[txt(k), trang + '#k=' + k]]);
    if (r[0] === 'NT' && !r[4]) s.getRange(i + 2, 5).setValue(txt('2-0 4-1 6-0'));
  });
  CacheService.getScriptCache().remove('lienket');
}

/** Chạy mỗi sáng: đóng phiếu quá 3 ngày không phản hồi, cập nhật cột Cảnh báo. */
function hangNgay() {
  khoaGhi(() => { const ds = docHet(); tuDong(ds); ds.filter(k => k.moi || XONG.indexOf(k.st) < 0).forEach(k => luu(k, ds, true)); });
}

/* ======================= PHÂN QUYỀN ======================= */

function lienKet() {
  const c = CacheService.getScriptCache().get('lienket');
  if (c) return JSON.parse(c);
  const s = sheet(SH.LK), v = s.getLastRow() > 1 ? s.getRange(2, 1, s.getLastRow() - 1, 6).getValues() : [], o = [];
  let n = 0;
  v.forEach((r, i) => { const vai = { CSKH: 'cs', KT: 'kt', NT: 'nt' }[String(r[0]).trim()]; if (!vai) return;
    o.push({ vai: vai, ten: String(r[1]), khoa: String(r[2]), nt: vai === 'nt' ? n++ : -1, dong: i + 2, dm: docDauMoi(r[5]), buoi: String(r[4] || '').split(/\s+/).filter(b => /^[0-6]-[0-2]$/.test(b)) }); });
  CacheService.getScriptCache().put('lienket', JSON.stringify(o), 300);
  return o;
}
/** Ô "Người liên hệ": "Tên, số; Tên, số" (đầu mối; chỉ huy trưởng hoặc người thay thế). */
function docDauMoi(o) { return String(o || '').split(';').slice(0, 2).map(p => { const i = p.lastIndexOf(','); return i < 0 ? { t: p.trim(), s: '' } : { t: p.slice(0, i).trim(), s: chuanSdt(p.slice(i + 1)) }; }).filter(p => p.t); }
const nhaThau = () => lienKet().filter(l => l.vai === 'nt');

/** Trả về bên đang gọi. Khóa của bên quản lý bắt đầu bằng chữ thường bất kỳ, khóa cư dân bắt đầu bằng "p". */
function ai(khoa) {
  khoa = String(khoa || '');
  if (khoa.length < 20) throw new Error('Link không đúng hoặc đã đổi. Vui lòng xin lại link.');
  if (khoa[0] === 'p') return { vai: 'cd', tk: khoa };
  if (khoa[0] === 'b' && khoa.indexOf('-') > 0) return docKhoaBuoi(khoa);
  const l = lienKet().find(x => x.khoa === khoa);
  if (!l) throw new Error('Link không đúng hoặc đã đổi. Vui lòng xin lại link.');
  return l;
}
/** Link riêng một buổi sửa của một nhà thầu: có chữ ký nên không đoán được, hết hạn sau 3 ngày. Thợ chỉ thấy các căn của buổi đó. */
const KHUNG = CA.concat(GIO);
function khoaBuoi(nt, h) {
  const pr = PropertiesService.getScriptProperties();
  let b = pr.getProperty('KHOA_BUOI'); if (!b) { b = khoaMoi(); pr.setProperty('KHOA_BUOI', b); }
  const d = 'b' + nt + '-' + h.d.replace(/-/g, '') + '-' + KHUNG.indexOf(h.g);
  return d + '-' + Utilities.computeHmacSha256Signature(d, b).map(x => ('0' + (x & 255).toString(16)).slice(-2)).join('').slice(0, 32);
}
function docKhoaBuoi(khoa) {
  const m = /^b(\d+)-(\d{4})(\d\d)(\d\d)-(\d+)-[0-9a-f]{32}$/.exec(khoa), h = m && { d: m[2] + '-' + m[3] + '-' + m[4], g: KHUNG[Number(m[5])] };
  if (!m || !h.g || khoaBuoi(Number(m[1]), h) !== khoa) throw new Error('Link không đúng hoặc đã đổi. Vui lòng xin lại link.');
  if (h.d < iso(Date.now() - 3 * NGAY)) throw new Error('Link của buổi này đã hết hạn. Vui lòng xin CSKH link mới.');
  return { vai: 'th', nt: Number(m[1]), d: h.d, g: h.g };
}
const daGiao = k => !!k.giao && !k.tu_kt && ['moi', 'kt', 'tc', 'tuchoi'].indexOf(k.st) < 0;
function thay(a, k) {
  if (a.vai === 'th') return k.nt === a.nt && daGiao(k) && !!k.hen && k.hen.d === a.d && k.hen.g === a.g && ['chot', 'xong', 'vattu', 'nguyennhan', 'vuong'].indexOf(k.st) >= 0;
  return a.vai === 'cs' || a.vai === 'cd' && k.tk === a.tk || a.vai === 'nt' && k.nt === a.nt && daGiao(k) || a.vai === 'kt' && (['kt', 'chuyen', 'vuong'].indexOf(k.st) >= 0 || k.st === 'chot' && k.hen.d <= homNay());
}
/** Phần dữ liệu của phiếu mà bên này được xem. */
function phan(a, k, ds) {
  const o = Object.assign({}, k); delete o.dong;
  if (k.st === 'chuyen' && (a.vai === 'cd' || a.vai === 'cs')) o.slots = buoiTrong(k, ds);
  if (a.vai !== 'cs' && a.vai !== 'cd') delete o.tk;
  if (a.vai === 'nt' && k.st === 'xong') o.tk = k.tk;   // để nhà thầu gửi link nghiệm thu
  if (a.vai === 'kt') { delete o.ten; delete o.sdt; o.log = k.log.filter(l => l[1] !== 'Cư dân' || !/[0-9]{8}/.test(l[2])); }
  if (a.vai === 'cd') {
    o.log = k.log.filter(l => !l[3]);
    ['note', 'gap', 'cham', 'vt', 'giao', 'mang', 'kh', 'quay', 'nhac', 'goilai', 'ho', 'gv'].forEach(x => delete o[x]);
    if (['moi', 'kt', 'tc', 'tuchoi', 'vuong'].indexOf(k.st) >= 0) delete o.kt;
    if (k.st === 'vuong') delete o.doi;
  }
  if (a.vai !== 'cs' && a.vai !== 'cd' && k.dg) o.dg = { s: k.dg.s, c: k.dg.c };   // lời góp ý chỉ CSKH đọc
  if (a.vai === 'nt' || a.vai === 'th') { delete o.vt; delete o.goilai; }
  if (a.vai === 'th') ['dg', 'kh', 'nhac', 'note'].forEach(x => delete o[x]);
  if ((a.vai === 'cs' || a.vai === 'nt') && k.st === 'chot') o.kb = khoaBuoi(k.nt, k.hen);
  return o;
}

/* ======================= CƯ DÂN ======================= */

function boot() {
  const c = cauHinh();
  return { toa: dsToa(), hotline: String(c['Hotline'] || ''), hm: HM, ranh: RANH.slice(0, 4), nt: nhaThau().map(n => n.ten) };
}

function gui(f, khoa) {
  f = f || {};
  const cs = khoa ? ai(khoa).vai === 'cs' : false;
  if (khoa && !cs) throw new Error('Chỉ CSKH được nhập hộ phiếu.');
  const toa = chu(f.toa, 3), can = chuanCan(f.can), cn = toa + '.' + can, cache = CacheService.getScriptCache();
  const lan = chu(f.lan, 40).replace(/\W/g, ''), kl = 'gui_' + lan;
  if (dsToa().indexOf(toa) < 0) throw new Error('Tòa này chưa nhận phiếu trên trang. Vui lòng liên hệ CSKH.');
  if (!coCan(toa, can)) throw new Error('Tòa ' + toa + ' không có căn này. Nhập tầng và số căn, ví dụ 0705 hoặc 12A05.');
  const sdt = chuanSdt(f.sdt);
  if (!sdt && !(cs && !f.sdt)) throw new Error('Số Zalo chưa đúng, cần 10 số.');
  const loi = (Array.isArray(f.ds) ? f.ds : []).slice(0, 10).map(l => ({ hm: Number(l.hm), nd: chu(l.nd, 600), anh: l.anh, khan: !!l.khan && Number(l.hm) < 2 }));
  if (!loi.length || loi.some(l => !HM[l.hm] || l.nd.length < 5)) throw new Error('Mỗi lỗi cần chọn loại hư hỏng và mô tả ngắn.');
  if (!cs) { xacMinhThe(toa, can, f.the); if (loi.some(l => !l.anh)) throw new Error('Mỗi lỗi cần một ảnh chỗ hỏng.'); }
  const blob = loi.map(l => l.anh ? giaiAnh(l.anh) : null);
  return khoaGhi(() => {
    if (lan && cache.get(kl)) return JSON.parse(cache.get(kl));   // mạng chập chờn gửi lại: không tạo phiếu trùng
    if (!cs) gioiHan('luot_' + sdt, 5, 'Số này đã gửi nhiều phiếu trong một giờ. Vui lòng thử lại sau hoặc gọi CSKH.');
    const tk = 'p' + khoaMoi(), bay = Date.now(), ds = docHet(), ma = [];
    loi.forEach((l, i) => {
      const k = { ma: 'BH-' + cn + '-' + ('00' + soMoi()).slice(-3), can: cn, ten: chu(f.ten, 80) || 'Không ghi tên', sdt: sdt, hm: l.hm, nd: l.nd,
        ranh: RANH.indexOf(f.ranh) >= 0 ? f.ranh : 'Chưa rõ', truoc: '', sau: '', st: 'moi', tu: bay, nhan: bay, lan: 0, nt: Math.min(NT_MAC_DINH[l.hm], nhaThau().length - 1), cham: 0, tin: 0, tk: tk, v: 0, log: [] };
      if (l.khan) k.gap = l.hm ? 'chập điện, tia lửa hoặc mùi khét' : 'nước đang chảy, tràn';
      if (blob[i]) k.truoc = luuAnh(blob[i], k.ma + '-truoc');
      ghi(k, cs ? 'CSKH' : 'Cư dân', cs ? 'Nhập hộ từ phiếu giấy' : 'Gửi yêu cầu kèm ảnh');
      ds.push(k); luu(k, ds); ma.push(k.ma);
    });
    const out = { tk: tk, ma: ma };
    if (lan) cache.put(kl, JSON.stringify(out), 3600);
    return out;
  });
}

/** Mất link: tìm lại bằng căn, số thẻ và 4 số cuối điện thoại. */
function traCuu(toa, can, the, sdt4) {
  toa = chu(toa, 3); can = chuanCan(can); sdt4 = String(sdt4 || '').replace(/\D/g, '');
  if (sdt4.length !== 4) throw new Error('Nhập 4 số cuối điện thoại đã ghi trên phiếu.');
  gioiHan('tc_' + toa + can, 8, 'Tra cứu quá nhiều lần. Vui lòng thử lại sau một giờ.');
  xacMinhThe(toa, can, the);
  const o = {};
  docHet().filter(k => k.can === toa + '.' + can && k.sdt && k.sdt.slice(-4) === sdt4).forEach(k => { o[k.tk] = 1; });
  return Object.keys(o);
}

/** Thẻ phải đang cấp cho đúng căn trong Kho thẻ. */
function xacMinhThe(toa, can, the) {
  the = String(the || '').trim();
  if (!/^\d{5,6}$/.test(the)) throw new Error('Nhập số in trên thẻ cư dân (5 hoặc 6 số).');
  const cache = CacheService.getScriptCache(), kc = 'sai_' + toa + can;
  if (Number(cache.get(kc) || 0) >= 6) throw new Error('Nhập sai số thẻ quá nhiều lần. Vui lòng thử lại sau một giờ hoặc gọi CSKH.');
  const id = cauHinh()['ID Sheet thẻ cư dân'];
  let s;
  try { s = id && SpreadsheetApp.openById(String(id)).getSheetByName('Kho thẻ'); } catch (e) { s = null; }
  if (!s) throw new Error('Chưa kiểm tra được số thẻ. Vui lòng gửi yêu cầu qua CSKH.');
  const v = s.getDataRange().getDisplayValues(), td = v[0].map(x => x.split('\n')[0].replace(/\s+/g, ' ').trim());
  const c = n => { const i = td.indexOf(n); if (i < 0) throw new Error('Chưa kiểm tra được số thẻ. Vui lòng gửi yêu cầu qua CSKH.'); return i; };
  const t = c('Tòa'), so = c('Số thẻ'), tt = c('Tình trạng'), cc = c('Căn');
  if (!v.some((r, i) => i && r[so].trim() === the && r[t].trim().toUpperCase() === toa && r[tt].trim() === 'Đã cấp' && chuanCan(r[cc]) === can)) {
    cache.put(kc, String(Number(cache.get(kc) || 0) + 1), 3600);
    throw new Error('Số thẻ này không khớp với căn đã nhập. Kiểm tra lại hoặc gọi CSKH.');
  }
}

/* ======================= XEM VÀ XỬ LÝ PHIẾU ======================= */

function tai(khoa) { return goi(ai(khoa), docHet()); }

function goi(a, ds) {
  const han = Date.now() - 90 * NGAY;
  const o = { vai: a.vai, nt: nhaThau().map(n => n.ten), toa: dsToa(), hotline: String(cauHinh()['Hotline'] || ''), trang: cauHinh()['Link trang'],
    ds: ds.filter(k => thay(a, k) && (XONG.indexOf(k.st) < 0 || a.vai === 'cd' || a.vai === 'cs' || (k.ngayxong || k.tu) > han)).map(k => phan(a, k, ds)) };
  if (a.vai === 'cd' && !o.ds.length) throw new Error('Không tìm thấy phiếu của link này.');
  if (a.vai === 'nt') { o.toi = a.nt; o.buoi = a.buoi; o.dm = a.dm; }
  if (a.vai === 'cs') { o.dms = nhaThau().map(n => n.dm); o.buois = nhaThau().map(n => n.buoi); }
  if (a.vai === 'th') { o.toi = a.nt; o.buoiTho = { d: a.d, g: a.g }; }
  return o;
}

/** Một thao tác của một bên trên một phiếu. v là phiên bản phiếu mà người dùng đang thấy. */
function lam(khoa, viec, ma, x, v) {
  const a = ai(khoa); x = x || {};
  const H = VIEC[a.vai];
  if (!H || !Object.prototype.hasOwnProperty.call(H, viec)) throw new Error('Bên này không có quyền làm thao tác đó.');
  const blob = x.anh ? giaiAnh(x.anh) : null;
  return khoaGhi(() => {
    const ds = docHet();
    if (['buoi', 'dot', 'nhanbuoi', 'daumoi', 'giaoviec', 'zalo'].indexOf(viec) >= 0) { H[viec](a, x, ds); return goi(ai(khoa), ds); }
    const k = ds.find(z => z.ma === ma);
    if (!k || !thay(a, k)) throw new Error('Phiếu này không còn ở bước của anh/chị. Bấm Tải lại.');
    if (v !== undefined && v !== null && Number(v) !== k.v) throw new Error('Phiếu vừa được người khác cập nhật. Đã tải lại, anh/chị xem rồi bấm lại.');
    const [buoc, fn] = H[viec];
    if (buoc && buoc.indexOf(k.st) < 0) throw new Error('Phiếu đã chuyển sang bước khác. Bấm Tải lại.');
    fn(k, x, ds, blob); luu(k, ds);
    return goi(a, ds);
  });
}

const can1 = v => { v = chu(v, 600); if (!v) throw new Error('Ghi ngắn gọn nội dung trước khi gửi.'); return v; };
const ngayTu = (d, tu) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d)) || isNaN(new Date(d + 'T12:00:00+07:00')) || d < tu || d > iso(Date.now() + 90 * NGAY)) throw new Error('Ngày chưa hợp lệ, chọn lại ngày.'); return d; };
const trongDs = (v, ds) => { if (ds.indexOf(v) < 0) throw new Error('Lựa chọn không hợp lệ.'); return v; };
const homNay = () => iso(Date.now());

function giaoKT(k, d, g, chuthem) { k.xem = { d: d, g: g }; k.tu_kt = 0; ghi(k, 'CSKH', chuthem + ' ' + ngayHen(k.xem), 'kt'); }
function chonBuoi(k, x, ds, ben) {
  if (!buoiTrong(k, ds).some(b => b.d === x.d && b.g === x.g)) throw new Error('Buổi này vừa đủ người. Vui lòng chọn buổi khác.');
  k.hen = { d: x.d, g: x.g }; k.doi = '';
  ghi(k, ben, (ben === 'CSKH' ? 'Gọi điện, chọn hộ ' : 'Chọn ') + ngayHen(k.hen), 'chot');
}
/** Ghi một lượt hẹn đúng hay trễ để tính bảng điểm nhà thầu. */
function chamHen(k) { if (k.hen) k.kh = (k.kh || []).concat([[Date.now(), k.nt, k.den && iso(k.den) <= k.hen.d || homNay() <= k.hen.d ? 1 : 0]]); }
const gtTho = x => { const t = chu(x.t, 60), s = chuanSdt(x.s); if (!t) throw new Error('Ghi tên thợ sẽ đến.'); if (x.s && !s) throw new Error('Số điện thoại thợ chưa đúng, cần 10 số.'); return { t: t, s: s }; };
const DANG_LAM = ['goi', 'chuyen', 'chot', 'vattu', 'nguyennhan'];
const LAM_NT = {   // việc của nhà thầu, dùng chung cho nhà thầu, thợ mở link buổi, kỹ thuật bấm hộ và CSKH ghi từ Zalo
  den: (k, x, ho) => { if (k.hen.d !== homNay()) throw new Error('Chỉ bấm Đang đến vào đúng ngày hẹn.'); k.den = Date.now(); ghi(k, 'Nhà thầu', 'Thợ đang đến' + ho); },
  vang: (k, x, ho) => {
    if (k.hen.d > homNay()) throw new Error('Chưa đến ngày hẹn.');
    chamHen(k); ghi(k, 'Nhà thầu', 'Thợ đến nhưng cư dân vắng nhà' + ho, 'chuyen');
    k.doi = 'Thợ đã đến nhưng anh/chị vắng nhà. Mời anh/chị chọn buổi khác.'; k.tin = 0;
  },
  xong: (k, x, ho, blob) => {
    const v = can1(x.v); chamHen(k); k.kq = v; k.doi = ''; k.sau = blob ? luuAnh(blob, k.ma + '-sau') : '';
    ghi(k, 'Nhà thầu', 'Báo xong' + ho + ': ' + v, 'xong'); k.ho = ho ? 1 : 0;
  },
  hen: (k, x, ho) => { if (k.st === 'chot' && k.hen.d < homNay()) chamHen(k); k.hen = { d: ngayTu(x.d, homNay()), g: trongDs(x.g, KHUNG) }; k.doi = ''; k.den = 0; k.tho = null; k.gv = 0; ghi(k, 'Nhà thầu', 'Hẹn ' + ngayHen(k.hen) + ho, 'chot'); },
  bao: (k, x, ho) => {
    const v = can1(x.v), st = trongDs(x.st, Object.keys(MAX_BAO)), d = ngayTu(x.d, iso(Date.now() + NGAY));
    if (d > iso(Date.now() + MAX_BAO[st] * NGAY)) throw new Error('Tối đa ' + MAX_BAO[st] + ' ngày.');
    if (k.st === 'chot') chamHen(k);
    k.quay = 1; k.lui = (k.lui || 0) + 1; k.bao = { d: d, nd: v }; k.doi = v; k.sau = '';
    ghi(k, 'Nhà thầu', TEN_TT[st] + ho + ': ' + v + ' Báo lại ' + dm(d), k.lui > 1 ? 'vuong' : st);
  },
  tiep: (k, x, ho) => { ghi(k, 'Nhà thầu', (k.st === 'vattu' ? 'Đã có vật tư' : 'Đã rõ nguyên nhân') + ho + ', mời chọn buổi', 'chuyen'); k.doi = 'Nhà thầu đã sẵn sàng sửa tiếp.'; k.tin = 0; }
};
const TU_BUOC = { den: ['chot'], vang: ['chot'], xong: DANG_LAM, hen: DANG_LAM, bao: DANG_LAM, tiep: ['vattu', 'nguyennhan'] };
const viecNT = (ten, ho, buoc) => [buoc || TU_BUOC[ten], (k, x, ds, blob) => { if (ten === 'xong' && !blob) throw new Error('Thêm ảnh sau khi sửa.'); LAM_NT[ten](k, x, ho || '', blob); }];
const HO = ' (kỹ thuật tòa nhà bấm hộ)';
function chuaDat(k, v, moLai) {
  k.quay = 1;
  k.sau = ''; k.loi = v; k.doi = ''; k.lan = moLai ? Math.max(1, k.lan) : k.lan + 1;
  ghi(k, 'Cư dân', (moLai ? 'Mở lại phiếu: ' : 'Chưa đạt: ') + v, k.tu_kt ? 'moi' : k.lan > 1 && !moLai ? 'vuong' : 'chuyen');
  k.tin = 1; k.tu_kt = 0;
}
const baoXongTin = (k, ben) => { if (!k.bt) { k.bt = 1; k.tu = Date.now(); ghi(k, ben, 'Gửi cư dân tin báo đã sửa xong'); } };

const BAC = ['Nhắn nhắc đầu mối nhà thầu', 'Báo Trưởng BQL gọi chỉ huy trưởng', 'Chuyển làm văn bản gửi nhà thầu và CĐT', 'Đề nghị CĐT thuê đơn vị khác'];
const VIEC = {
  cd: {
    chonbuoi: [['chuyen'], (k, x, ds) => chonBuoi(k, x, ds, 'Cư dân')],
    huy: [['chot'], k => { if (k.hen.d < homNay()) chamHen(k); ghi(k, 'Cư dân', 'Xin đổi buổi', 'chuyen'); }],
    doi: [['chuyen'], (k, x) => { k.doi = can1(x.v); ghi(k, 'Cư dân', 'Không buổi nào phù hợp: ' + k.doi, 'goi'); }],
    dat: [['xong'], (k, x) => {
      const s = Number(x.s || 0);
      if (s) {
        if ([1, 2, 3, 4, 5].indexOf(s) < 0) throw new Error('Chọn từ 1 đến 5 sao.');
        k.dg = { s: s, c: (Array.isArray(x.c) ? x.c : []).map(Number).filter((c, i, m) => c >= 0 && c < KHEN && c % 1 === 0 && m.indexOf(c) === i), g: chu(x.g, 400) };
        if (s < 3) k.goilai = 1;
      }
      ghi(k, 'Cư dân', 'Xác nhận đạt' + (s ? ', chấm ' + s + ' sao' : ''), 'dong');
    }],
    chua: [['xong'], (k, x) => chuaDat(k, can1(x.v))],
    molai: [['im'], k => chuaDat(k, 'Vẫn còn lỗi', true)]
  },
  cs: {
    nhan: [['moi'], (k, x) => giaoKT(k, ngayTu(x.d, homNay()), trongDs(x.g, CA), 'Tiếp nhận, giao kỹ thuật kiểm tra')],
    dot: (a, x, ds) => {
      const d = ngayTu(x.d, homNay()), g = trongDs(x.g, CA), c = (Array.isArray(x.can) ? x.can : []).slice(0, 6);
      ds.filter(k => k.st === 'moi' && k.hm === 3 && c.indexOf(k.can) >= 0).forEach(k => { giaoKT(k, d, g, 'Giao kỹ thuật kiểm tra theo đợt'); luu(k, ds); });
    },
    kiemlai: [['tc', 'cu', 'kt'], k => ghi(k, 'CSKH', 'Xếp lại lịch kiểm tra', 'moi')],
    tuchoi: [['tc'], (k, x) => { k.ly = trongDs(x.ly, LY); ghi(k, 'CSKH', 'Từ chối: ' + k.ly, 'tuchoi'); }],
    chonbuoi: [['chuyen'], (k, x, ds) => chonBuoi(k, x, ds, 'CSKH')],
    lamlai: [['vuong'], (k, x) => { k.nt = trongDs(Number(x.nt), nhaThau().map(n => n.nt)); k.giao = 1; k.lui = 0; k.tin = 0; k.doi = 'BQLTN đã có hướng xử lý, mời anh/chị chọn buổi.'; ghi(k, 'CSKH', 'Đã có hướng xử lý, giao ' + nhaThau()[k.nt].ten, 'chuyen'); }],
    datho: [['xong'], k => ghi(k, 'CSKH', 'Ghi nhận cư dân báo đạt qua điện thoại', 'dong')],
    guitin: [['chuyen', 'xong', 'kt', 'chot'], k => { if (k.st === 'xong') return baoXongTin(k, 'CSKH'); if (k.st === 'chuyen') k.tin = 1; ghi(k, 'CSKH', k.st === 'kt' ? 'Báo cư dân lịch kiểm tra' : 'Gửi cư dân tin kèm link'); }],
    nhac: [['goi', 'chot', 'vattu', 'nguyennhan'], (k, x) => { const b = [1, 2, 3, 4].indexOf(Number(x.b)) < 0 ? 1 : Number(x.b); ghi(k, 'CSKH', BAC[b - 1], '', 1); k.nhac = { b: b, t: Date.now() }; }],
    giaoviec: (a, x, ds) => {
      const l = ds.filter(k => daGiao(k) && k.nt === Number(x.nt) && (x.d ? k.st === 'chot' && k.hen.d === x.d && k.hen.g === x.g : k.st === 'goi'));
      if (!l.length) throw new Error('Không còn căn nào trong tin này. Bấm Tải lại.');
      l.forEach(k => { k.gv = Date.now(); ghi(k, 'CSKH', 'Gửi nhà thầu tin giao việc', '', 1); luu(k, ds); });
    },
    /** Ghi kết quả nhà thầu nhắn qua Zalo cho nhiều phiếu. Một phiếu lỗi thì không ghi phiếu nào. */
    zalo: (a, x, ds) => {
      const l = (Array.isArray(x.l) ? x.l : []).slice(0, 30);
      if (!l.length) throw new Error('Chọn ít nhất một phiếu để lưu.');
      if (l.some((o, i) => l.findIndex(z => z.ma === o.ma) !== i)) throw new Error('Một phiếu chỉ ghi một kết quả.');
      const viec = l.map(o => {
        const k = ds.find(z => z.ma === o.ma), ten = trongDs(o.kq, Object.keys(LAM_NT));
        if (!k || !daGiao(k) || Number(o.v0) !== k.v) throw new Error('Phiếu ' + chu(o.ma, 30) + ' vừa được cập nhật. Bấm Tải lại rồi đọc tin lần nữa.');
        if (TU_BUOC[ten].indexOf(k.st) < 0) throw new Error('Căn ' + k.can + ': kết quả này không hợp với bước hiện tại của phiếu.');
        return { k: k, ten: ten, o: o, blob: o.anh ? giaiAnh(o.anh) : null };
      });
      viec.forEach(z => { try { LAM_NT[z.ten](z.k, z.o, ' (CSKH ghi từ Zalo)', z.blob); } catch (e) { throw new Error('Căn ' + z.k.can + ': ' + e.message); } });
      viec.forEach(z => { z.k.cham = (z.k.cham || 0) + 1; luu(z.k, ds); });
    },
    themanh: [['xong'], (k, x, ds, blob) => { if (!blob) throw new Error('Chọn ảnh sau khi sửa.'); k.sau = luuAnh(blob, k.ma + '-sau'); ghi(k, 'CSKH', 'Thêm ảnh sau khi sửa'); }],
    dagoi: [['dong'], k => { k.goilai = 0; ghi(k, 'CSKH', 'Đã gọi lại cư dân chấm dưới 3 sao', '', 1); }],
    lienhe: [null, (k, x, ds) => {
      const sdt = chuanSdt(x.sdt); if (!sdt) throw new Error('Số Zalo chưa đúng, cần 10 số.');
      const ten = chu(x.ten, 80), cung = ds.filter(z => z.tk === k.tk);
      cung.forEach(z => { z.sdt = sdt; if (ten) z.ten = ten; ghi(z, 'CSKH', 'Cập nhật liên hệ cư dân', '', 1); if (z !== k) luu(z, ds); });
    }]
  },
  kt: {
    vang: viecNT('vang', HO), baoxong: viecNT('xong', HO, ['chot']),
    kq: [['kt'], (k, x, ds, blob) => {
      const v = can1(x.v), o = trongDs(x.o, ['nt', 'tu', 'chung', 'khong']);
      if (o === 'tu' && !blob) throw new Error('Thêm ảnh sau khi sửa.');
      k.kt = v; k.tin = 0; k.doi = ''; k.sau = '';
      if (o === 'nt') { k.nt = trongDs(Number(x.nt), nhaThau().map(n => n.nt)); k.giao = 1; k.mang = chu(x.mang, 300); ghi(k, 'Kỹ thuật', 'Đã kiểm tra: ' + v + ' Chuyển ' + nhaThau()[k.nt].ten, 'chuyen'); }
      if (o === 'tu') { k.tu_kt = 1; k.kq = v; k.vt = chu(x.vt, 300); k.sau = luuAnh(blob, k.ma + '-sau'); ghi(k, 'Kỹ thuật', 'Đã tự sửa xong: ' + v, 'xong'); }
      if (o === 'chung') { k.doi = v; ghi(k, 'Kỹ thuật', 'Đề nghị kiểm tra chung: ' + v, 'vuong', 1); }
      if (o === 'khong') ghi(k, 'Kỹ thuật', 'Đề nghị không bảo hành: ' + v, 'tc', 1);
    }]
  },
  nt: {
    daumoi: (a, x) => {
      const p = (Array.isArray(x.p) ? x.p : []).slice(0, 2).map(q => ({ t: chu(q && q.t, 60).replace(/[;,]/g, ' '), s: chuanSdt(q && q.s) }));
      if (!p[0] || p.some((q, i) => (i === 0 || q.t) && (!q.t || !q.s)) || p[1] && x.p[1].s && !p[1].t) throw new Error('Mỗi người cần tên và số điện thoại 10 số.');
      const s = sheet(SH.LK); s.getRange(1, 6).setValue('Người liên hệ (đầu mối; chỉ huy trưởng)');
      s.getRange(a.dong, 6).setValue(txt(p.filter(q => q.t).map(q => q.t + ', ' + q.s).join('; '))); CacheService.getScriptCache().remove('lienket');
    },
    nhanbuoi: (a, x, ds) => {
      const tho = gtTho(x), l = ds.filter(k => k.nt === a.nt && k.st === 'chot' && k.hen.d === x.d && k.hen.g === x.g);
      if (!l.length) throw new Error('Buổi này không còn căn nào. Bấm Tải lại.');
      l.forEach(k => { k.tho = tho; ghi(k, 'Nhà thầu', 'Nhận việc, thợ đến: ' + tho.t); luu(k, ds); });
    },
    den: viecNT('den'), vang: viecNT('vang'),
    buoi: (a, x) => {
      const b = (Array.isArray(x.b) ? x.b : []).filter(z => /^[0-6]-[0-2]$/.test(z)).slice(0, 21);
      sheet(SH.LK).getRange(a.dong, 5).setValue(txt(b.join(' ') || '-')); CacheService.getScriptCache().remove('lienket');
    },
    henlich: [['goi'], (k, x) => { k.hen = { d: ngayTu(x.d, homNay()), g: trongDs(x.g, GIO) }; k.doi = ''; ghi(k, 'Nhà thầu', 'Gọi điện chốt ' + ngayHen(k.hen), 'chot'); }],
    bao: viecNT('bao', '', ['chot', 'vattu', 'nguyennhan']),
    tiep: viecNT('tiep'),
    baoxong: viecNT('xong', '', ['chot']),
    guitin: [['xong'], k => baoXongTin(k, 'Nhà thầu')]
  },
  th: { den: viecNT('den'), vang: viecNT('vang'), baoxong: viecNT('xong', '', ['chot']), bao: viecNT('bao', '', ['chot']) }
};
// CSKH làm thay nhà thầu không mở trang: buổi nhận sửa, người liên hệ, tên thợ
['buoi', 'daumoi', 'nhanbuoi'].forEach(v => { VIEC.cs[v] = (a, x, ds) => { const n = nhaThau()[Number(x.nt)]; if (!n) throw new Error('Chọn nhà thầu.'); VIEC.nt[v](n, x, ds); }; });

function buoiTrong(k, ds) {
  const n = nhaThau()[k.nt], o = [];
  if (!n) return o;
  for (let i = 1; i <= 21 && o.length < 4; i++) {
    const d = iso(Date.now() + i * NGAY), thu = new Date(d + 'T00:00:00Z').getUTCDay();
    CA.forEach((g, c) => {
      if (o.length >= 4 || n.buoi.indexOf(thu + '-' + c) < 0) return;
      const cn = {}; ds.forEach(z => { if (z.nt === k.nt && z.st === 'chot' && z.hen && z.hen.d === d && z.hen.g === g) cn[z.can] = 1; });
      if (cn[k.can] || Object.keys(cn).length < TOI_DA) o.push({ d: d, g: g, co: Object.keys(cn).length });
    });
  }
  return o;
}

function ghi(k, ben, viec, st, nb) {
  const t = Date.now(); k.log.push([t, ben, viec, nb ? 1 : 0]);
  if (st) { k.st = st; k.tu = t; if (st === 'xong') k.bt = 0; k.nhac = null; if (st === 'chuyen' || st === 'moi') { k.hen = null; k.tho = null; k.den = 0; k.ho = 0; k.gv = 0; } k.ngayxong = st === 'dong' || st === 'im' || st === 'tuchoi' ? t : 0; }
  if (ben === 'CSKH') k.cham = (k.cham || 0) + 1;
  k.moi = (k.moi || []).concat([[t, ben, viec]]);
}
function tuDong(ds) { ds.forEach(k => { if (k.st === 'xong' && k.bt && Date.now() - k.tu >= 3 * NGAY) ghi(k, 'Hệ thống', 'Tự đóng sau 3 ngày cư dân không phản hồi', 'im'); }); }

/* ======================= LƯU TRỮ ======================= */

function docHet() {
  const s = sheet(SH.P), n = s.getLastRow() - 1;
  if (n < 1) return [];
  const o = [];
  s.getRange(2, C_DL, n, 1).getValues().forEach((r, i) => { if (!r[0]) return; try { const k = JSON.parse(r[0]); k.dong = i + 2; o.push(k); } catch (e) { Logger.log('Dòng ' + (i + 2) + ' hỏng cột Dữ liệu.'); } });
  return o;
}
function luu(k, ds, chiNeuDoi) {
  const s = sheet(SH.P), moi = k.moi || []; delete k.moi;
  if (!chiNeuDoi || moi.length) k.v = (k.v || 0) + 1;
  const dong = k.dong || s.getLastRow() + 1, ban = Object.assign({}, k); delete ban.dong;
  const ngayLan = {}; ds.filter(z => z.can === k.can).forEach(z => { ngayLan[iso(z.nhan)] = 1; });
  const hang = [k.ma, k.can, 'Lần ' + (Object.keys(ngayLan).sort().indexOf(iso(k.nhan)) + 1), ngay(k.nhan), k.nd, k.hen ? ngayHen(k.hen) : k.lich || '', k.st === 'moi' && k.log.length < 2 ? '' : TEN_TT[k.st],
    k.ngayxong ? ngay(k.ngayxong) : '', canhBao(k), k.kt || k.note || '', k.dg ? 'Cư dân chấm ' + k.dg.s + ' sao' : AI_GIU[k.st] || '', HM[k.hm], k.giao && nhaThau()[k.nt] ? nhaThau()[k.nt].ten : '', k.ten, k.sdt, k.vt || ''].map(txt).concat(JSON.stringify(ban));
  s.getRange(dong, 1, 1, COT.length).setValues([hang]); k.dong = dong;
  if (moi.length) { const nk = sheet(SH.NK); nk.getRange(nk.getLastRow() + 1, 1, moi.length, 4).setValues(moi.map(l => [ngayGio(l[0]), k.ma, l[1], l[2]].map(txt))); }
}
function canhBao(k) {
  if (XONG.indexOf(k.st) >= 0) return '';
  const n = Math.round((Date.parse(homNay()) - Date.parse(iso(k.nhan))) / NGAY);
  return n > 7 ? 'Tím: quá 7 ngày' : k.st !== 'moi' && n > 5 ? 'Vàng: quá 5 ngày' : k.st === 'moi' && n > 2 ? 'Đỏ: quá 2 ngày' : '';
}

function khoaGhi(fn) {
  const l = LockService.getScriptLock();
  try { l.waitLock(25000); } catch (e) { throw new Error('Hệ thống đang bận. Vui lòng bấm lại sau ít giây.'); }
  try { const r = fn(); SpreadsheetApp.flush(); return r; } finally { l.releaseLock(); }
}

function thuMucAnh() {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('FOLDER_ID');
  if (id) try { return DriveApp.getFolderById(id); } catch (e) { /* tạo lại */ }
  const f = DriveApp.createFolder('Bảo hành căn hộ West Sky – ảnh'); p.setProperty('FOLDER_ID', f.getId()); return f;
}
function giaiAnh(a) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(a));
  if (!m) throw new Error('Ảnh chưa đúng dạng, chọn ảnh JPG hoặc PNG.');
  if (m[2].length > 4e6) throw new Error('Ảnh quá lớn.');
  return { b: Utilities.base64Decode(m[2]), t: 'image/' + m[1] };
}
function luuAnh(b, ten) { return thuMucAnh().createFile(Utilities.newBlob(b.b, b.t, ten + (b.t === 'image/png' ? '.png' : '.jpg'))).getId(); }
/** Ảnh để riêng tư trên Drive, chỉ trả cho bên được xem phiếu. */
function layAnh(khoa, ma, loai) {
  const a = ai(khoa), k = docHet().find(z => z.ma === ma);
  if (!k || !thay(a, k)) throw new Error('Không xem được ảnh này.');
  const id = loai === 'sau' ? k.sau : k.truoc;
  if (!id) return '';
  const b = DriveApp.getFileById(id).getBlob();
  return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
}

/* ======================= TIỆN ÍCH ======================= */

function bangTinh() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Chưa cài đặt máy chủ: hãy chạy hàm caiDat.');
  return SpreadsheetApp.openById(id);
}
function sheet(ten) { const s = bangTinh().getSheetByName(ten); if (!s) throw new Error('Thiếu trang tính "' + ten + '": hãy chạy hàm caiDat.'); return s; }
function taoSheet(ss, ten, cot) {
  let s = ss.getSheetByName(ten);
  if (!s) s = ss.insertSheet(ten);
  if (s.getLastRow() === 0) { s.appendRow(cot); s.getRange(1, 1, 1, cot.length).setFontWeight('bold').setBackground('#eef4fb').setWrap(true); s.setFrozenRows(1); }
  return s;
}
function cauHinh() {
  const s = sheet(SH.CH), o = {};
  if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, 2).getValues().forEach(r => { if (r[0]) o[String(r[0]).trim()] = r[1]; });
  return o;
}
function datCauHinh(khoa, gt) {
  const s = sheet(SH.CH), v = s.getRange(1, 1, s.getLastRow(), 1).getValues(), i = v.findIndex(r => r[0] === khoa);
  if (i < 0) s.appendRow([khoa, gt]); else s.getRange(i + 1, 2).setValue(gt);
}
const dsToa = () => String(cauHinh()['Tòa đang mở'] || '').toUpperCase().split(/[,;\s]+/).filter(t => TANG[t]);
const coCan = (t, c) => !(t === 'W4' && c === '0110') && TANG[t].split(' ').some(x => c.indexOf(x) === 0 && SO[t].split(' ').indexOf(c.slice(x.length)) >= 0);
function gioiHan(k, max, loi) { const c = CacheService.getScriptCache(), n = Number(c.get(k) || 0); if (n >= max) throw new Error(loi); c.put(k, String(n + 1), 3600); }
function soMoi() { const p = PropertiesService.getScriptProperties(), n = Number(p.getProperty('SO') || 0) + 1; p.setProperty('SO', String(n)); return n; }
function khoaMoi() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32); }
function chuanCan(v) {
  const c = String(v || '').toUpperCase().replace(/\s/g, '').replace(/^W0?\d[-.]/, '').replace(/[^0-9A-Z]/g, '');
  return /^\d{3}$/.test(c) ? '0' + c : c;
}
function chuanSdt(v) { let s = String(v || '').replace(/[\s.\-()]/g, ''); if (/^\+?84\d{9}$/.test(s)) s = '0' + s.replace(/^\+?84/, ''); return /^0\d{9}$/.test(s) ? s : ''; }
function chu(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max || 200); }
/** Ghi ô dưới dạng chữ: giữ số 0 đầu, chặn công thức. */
function txt(v) { v = String(v == null ? '' : v); return v ? "'" + v : ''; }
const iso = t => Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd');
const ngay = t => Utilities.formatDate(new Date(t), TZ, 'dd/MM/yyyy');
const ngayGio = t => Utilities.formatDate(new Date(t), TZ, 'dd/MM/yyyy HH:mm');
const dm = d => d.split('-').reverse().slice(0, 2).join('/');
const ngayHen = h => h.g + ', ' + ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(h.d + 'T00:00:00Z').getUTCDay()] + ' ' + dm(h.d);
