/** DMX Lead Receiver – Google Apps Script
 * Script Properties cần có:
 * SPREADSHEET_ID = ID Google Sheets
 * TELEGRAM_BOT_TOKEN = (tuỳ chọn) token BotFather
 * TELEGRAM_CHAT_ID = (tuỳ chọn) chat/group ID
 */
function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (data && data.action && String(data.action).indexOf('admin_') === 0) {
      return handleAdmin_(data);
    }
    var required = ['category','name','phone','province'];
    required.forEach(function(k){ if (!String(data[k] || '').trim()) throw new Error('Thiếu thông tin bắt buộc.'); });
    if (!/^0\d{9}$/.test(String(data.phone).replace(/\D/g,''))) throw new Error('Số điện thoại không hợp lệ.');
    if (data.consent !== true) throw new Error('Chưa có sự đồng ý liên hệ.');
    var props = PropertiesService.getScriptProperties();
    var spreadsheetId = props.getProperty('SPREADSHEET_ID');
    if (!spreadsheetId) throw new Error('Chưa cấu hình SPREADSHEET_ID.');
    var ss = SpreadsheetApp.openById(spreadsheetId);
    var sheet = ss.getSheetByName('Leads') || ss.insertSheet('Leads');
    if (sheet.getLastRow() === 0) sheet.appendRow(['Mã yêu cầu','Thời gian','Danh mục','Nhu cầu chi tiết','Ngân sách','Mục đích','Thời gian mua','Thương hiệu','Ưu tiên','Họ tên','Điện thoại','Tỉnh/thành','Xã/phường','Thôn/xóm','Địa chỉ','Ghi chú','Nguồn','UTM','Mã tỉnh','Mã xã/phường']);
    ensureAddressCodeColumns_(sheet);
    var reference = 'DMX-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random()*900);
    var row = [reference,new Date(),safeCell_(data.category_label||data.category),JSON.stringify(data.specs||{}),safeCell_(data.budget||''),safeCell_(data.purpose||''),safeCell_(data.purchase_time||''),safeCell_(data.brand||''),(data.priorities||[]).join(', '),safeCell_(data.name),safeCell_(data.phone),safeCell_(data.province),safeCell_(data.ward||''),'',safeCell_(data.address||''),safeCell_(data.note||''),safeCell_(data.source||''),JSON.stringify(data.utm||{}),safeCell_(data.province_code||''),safeCell_(data.ward_code||'')];
    sheet.appendRow(row);
    sendTelegram_(props, reference, data);
    return output_({ok:true,reference:reference});
  } catch (err) { return output_({ok:false,error:err.message || 'Lỗi xử lý dữ liệu.'}); }
}
function doGet() { return output_({ok:true,service:'DMX Lead Receiver',status:'ready'}); }
function output_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function sendTelegram_(props, reference, data) {
  var token=props.getProperty('TELEGRAM_BOT_TOKEN'), chat=props.getProperty('TELEGRAM_CHAT_ID');
  if (!token || !chat) return;
  var msg='🔔 KHÁCH HÀNG MỚI – '+reference+'\n'+'Danh mục: '+(data.category_label||data.category)+'\n'+'Khách: '+data.name+'\n'+'Điện thoại: '+data.phone+'\n'+'Địa chỉ: '+[data.address,data.hamlet,data.ward,data.province].filter(Boolean).join(', ')+'\n'+'Ngân sách: '+(data.budget||'Chưa cung cấp')+'\n'+'Thời gian mua: '+(data.purchase_time||'Chưa cung cấp');
  try { UrlFetchApp.fetch('https://api.telegram.org/bot'+token+'/sendMessage',{method:'post',contentType:'application/json',payload:JSON.stringify({chat_id:chat,text:msg}),muteHttpExceptions:true}); } catch(e) { console.error('Telegram notify failed: '+e); }
}

/** Admin API: chỉ Cloudflare Function có secret mới được gọi. */
function handleAdmin_(data) {
  var props = PropertiesService.getScriptProperties();
  var expected = props.getProperty('DMX_ADMIN_API_SECRET');
  if (!expected || !data.secret || !constantTimeEquals_(String(data.secret), String(expected))) {
    return output_({ ok: false, error: 'Unauthorized' });
  }
  try {
    if (data.action === 'admin_list') return output_(adminList_());
    if (data.action === 'admin_update') return output_(adminUpdate_(data));
    return output_({ ok: false, error: 'Unknown admin action' });
  } catch (err) {
    return output_({ ok: false, error: err.message || 'Admin operation failed' });
  }
}
function constantTimeEquals_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function ensureAdminColumns_(sheet) {
  var headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 18)).getValues()[0];
  var required = ['Trạng thái chăm sóc', 'Ngày hẹn gọi lại', 'Ghi chú nội bộ'];
  required.forEach(function(name) {
    if (headers.indexOf(name) === -1) {
      var col = sheet.getLastColumn() + 1;
      sheet.getRange(1, col).setValue(name);
      headers.push(name);
    }
  });
  return headers;
}
function adminList_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Chưa cấu hình SPREADSHEET_ID.');
  var sheet = SpreadsheetApp.openById(id).getSheetByName('Leads');
  if (!sheet || sheet.getLastRow() < 2) return { ok: true, leads: [] };
  var headers = ensureAdminColumns_(sheet);
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  var index = {};
  headers.forEach(function(h, i) { index[h] = i; });
  var leads = rows.slice(-300).reverse().map(function(r) {
    return {
      reference: String(r[0] || ''),
      created_at: r[1] instanceof Date ? r[1].toISOString() : String(r[1] || ''),
      category: String(r[2] || ''),
      name: String(r[9] || ''),
      phone: String(r[10] || ''),
      province: String(r[11] || ''),
      ward: String(r[12] || ''),
      address: String(r[14] || ''),
      budget: String(r[4] || ''),
      purchase_time: String(r[6] || ''),
      source: String(r[16] || ''),
      status: String(r[index['Trạng thái chăm sóc']] || 'Mới'),
      follow_up: r[index['Ngày hẹn gọi lại']] instanceof Date ? r[index['Ngày hẹn gọi lại']].toISOString().slice(0,10) : String(r[index['Ngày hẹn gọi lại']] || ''),
      internal_note: String(r[index['Ghi chú nội bộ']] || '')
    };
  });
  return { ok: true, leads: leads };
}
function adminUpdate_(data) {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var sheet = SpreadsheetApp.openById(id).getSheetByName('Leads');
  if (!sheet || sheet.getLastRow() < 2) throw new Error('Không tìm thấy khách hàng.');
  var headers = ensureAdminColumns_(sheet);
  var ref = String(data.reference || '');
  if (!ref) throw new Error('Thiếu mã yêu cầu.');
  var refs = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  var row = -1;
  for (var i = 0; i < refs.length; i++) if (String(refs[i][0]) === ref) { row = i + 2; break; }
  if (row < 0) throw new Error('Không tìm thấy khách hàng.');
  var allowed = ['Mới', 'Đã liên hệ', 'Đang tư vấn', 'Đã mua', 'Không thành công'];
  var status = String(data.status || 'Mới');
  if (allowed.indexOf(status) < 0) throw new Error('Trạng thái không hợp lệ.');
  sheet.getRange(row, headers.indexOf('Trạng thái chăm sóc') + 1).setValue(status);
  sheet.getRange(row, headers.indexOf('Ngày hẹn gọi lại') + 1).setValue(String(data.follow_up || '').slice(0,10));
  sheet.getRange(row, headers.indexOf('Ghi chú nội bộ') + 1).setValue(safeCell_(String(data.internal_note || '').slice(0,1000)));
  return { ok: true };
}
function safeCell_(value) {
  var s = String(value == null ? '' : value);
  return /^[=+@\\-]/.test(s) ? "'" + s : s;
}

function ensureAddressCodeColumns_(sheet) {
  var headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 18)).getValues()[0];
  [['Mã tỉnh',19],['Mã xã/phường',20]].forEach(function(item) {
    if (headers.indexOf(item[0]) === -1) sheet.getRange(1, item[1]).setValue(item[0]);
  });
}
