/** DMX Lead Receiver – Google Apps Script
 * Script Properties cần có:
 * SPREADSHEET_ID = ID Google Sheets
 * TELEGRAM_BOT_TOKEN = (tuỳ chọn) token BotFather
 * TELEGRAM_CHAT_ID = (tuỳ chọn) chat/group ID
 */
function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var required = ['category','name','phone','province','ward','address'];
    required.forEach(function(k){ if (!String(data[k] || '').trim()) throw new Error('Thiếu thông tin bắt buộc.'); });
    if (!/^0\d{9}$/.test(String(data.phone).replace(/\D/g,''))) throw new Error('Số điện thoại không hợp lệ.');
    if (data.consent !== true) throw new Error('Chưa có sự đồng ý liên hệ.');
    var props = PropertiesService.getScriptProperties();
    var spreadsheetId = props.getProperty('SPREADSHEET_ID');
    if (!spreadsheetId) throw new Error('Chưa cấu hình SPREADSHEET_ID.');
    var ss = SpreadsheetApp.openById(spreadsheetId);
    var sheet = ss.getSheetByName('Leads') || ss.insertSheet('Leads');
    if (sheet.getLastRow() === 0) sheet.appendRow(['Mã yêu cầu','Thời gian','Danh mục','Nhu cầu chi tiết','Ngân sách','Mục đích','Thời gian mua','Thương hiệu','Ưu tiên','Họ tên','Điện thoại','Tỉnh/thành','Xã/phường','Thôn/xóm','Địa chỉ','Ghi chú','Nguồn','UTM']);
    var reference = 'DMX-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random()*900);
    var row = [reference,new Date(),data.category_label||data.category,JSON.stringify(data.specs||{}),data.budget||'',data.purpose||'',data.purchase_time||'',data.brand||'',(data.priorities||[]).join(', '),data.name,data.phone,data.province,data.ward,data.hamlet||'',data.address,data.note||'',data.source||'',JSON.stringify(data.utm||{})];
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
