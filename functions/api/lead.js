export async function onRequestPost({ request, env }) {
  const json = (data, status=200) => new Response(JSON.stringify(data), {status, headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
  let data;
  try { data = await request.json(); } catch { return json({ok:false,error:'Dữ liệu gửi lên không hợp lệ.'},400); }
  if (!data || typeof data !== 'object') return json({ok:false,error:'Thiếu dữ liệu.'},400);
  if (data.website) return json({ok:true,reference:'IGNORED'});
  const required = ['category','name','phone','province','ward','address'];
  for (const key of required) if (!String(data[key]||'').trim()) return json({ok:false,error:`Thiếu trường bắt buộc: ${key}`},400);
  if (!/^0\d{9}$/.test(String(data.phone).replace(/\D/g,''))) return json({ok:false,error:'Số điện thoại không hợp lệ.'},400);
  if (data.consent !== true) return json({ok:false,error:'Chưa có sự đồng ý liên hệ.'},400);
  if (!env.GOOGLE_SCRIPT_URL) return json({ok:false,error:'Backend chưa được cấu hình. Vui lòng thử lại sau.'},503);
  const clean = {
    category:String(data.category).slice(0,40), category_label:String(data.category_label||'').slice(0,80),
    specs: data.specs && typeof data.specs==='object' ? data.specs : {}, budget:String(data.budget||'').slice(0,40),
    purpose:String(data.purpose||'').slice(0,80), purchase_time:String(data.purchase_time||'').slice(0,50),
    brand:String(data.brand||'').slice(0,50), priorities:Array.isArray(data.priorities)?data.priorities.slice(0,10).map(x=>String(x).slice(0,50)):[],
    note:String(data.note||'').slice(0,500), name:String(data.name).trim().slice(0,80), phone:String(data.phone).replace(/\D/g,'').slice(0,10),
    province:String(data.province).slice(0,80), ward:String(data.ward).slice(0,100), hamlet:String(data.hamlet||'').slice(0,120),
    address:String(data.address).slice(0,200), consent:true, source:String(data.source||'').slice(0,500),
    utm:data.utm && typeof data.utm==='object' ? data.utm : {}, created_at:new Date().toISOString()
  };
  try {
    const upstream = await fetch(env.GOOGLE_SCRIPT_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(clean)});
    const result = await upstream.json();
    if (!upstream.ok || !result.ok) return json({ok:false,error:result.error||'Không lưu được yêu cầu.'},502);
    return json({ok:true,reference:result.reference||'Đã tiếp nhận'});
  } catch (e) { return json({ok:false,error:'Không kết nối được hệ thống tiếp nhận. Vui lòng thử lại.'},502); }
}
