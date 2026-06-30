// API：封装 Supabase 客户端与 Edge Function 调用（携带 JWT）。无密钥硬编码。
window.API=(function(){
  var sb=null;
  function cfg(){ return window.MIKIDO_ADMIN||{}; }
  function configured(){ var c=cfg(); return !!(c.SUPABASE_URL && c.SUPABASE_PUBLISHABLE_KEY && c.FUNCTIONS_BASE && window.supabase); }
  function client(){ if(!sb && configured()){ sb=window.supabase.createClient(cfg().SUPABASE_URL, cfg().SUPABASE_PUBLISHABLE_KEY, { auth:{ persistSession:true, storage: window.sessionStorage } }); } return sb; }
  async function fn(name, body){
    var c=cfg(); var sess=await client().auth.getSession(); var token=sess&&sess.data&&sess.data.session?sess.data.session.access_token:"";
    var res=await fetch(c.FUNCTIONS_BASE.replace(/\/$/,"")+"/"+name,{ method:"POST",
      headers:{ "Content-Type":"application/json", "apikey":c.SUPABASE_PUBLISHABLE_KEY, "Authorization":"Bearer "+token },
      body:JSON.stringify(body||{}) });
    var j=null; try{ j=await res.json(); }catch(_){}
    if(!res.ok||(j&&j.ok===false)){ var e=new Error((j&&j.error&&j.error.message)||("请求失败 "+res.status)); e.code=(j&&j.error&&j.error.code)||("http_"+res.status); throw e; }
    return j?j.data:null;
  }
  return { client, configured, fn };
})();
