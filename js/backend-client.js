// 后端调用封装：仅使用公开配置；统一 fetch；无密钥；失败安全降级。
(function(){
  function cfg(){ return window.MIKIDO_BACKEND || { ENABLED:false }; }
  function enabled(){ var c=cfg(); return !!(c.ENABLED && c.FUNCTIONS_BASE && c.SUPABASE_PUBLISHABLE_KEY); }
  async function callFunction(name, opts){
    var c=cfg();
    if(!enabled()) { var e=new Error("backend_unconfigured"); e.code="unconfigured"; throw e; }
    var headers = Object.assign({ "Content-Type":"application/json", "apikey": c.SUPABASE_PUBLISHABLE_KEY }, (opts&&opts.headers)||{});
    var res = await fetch(c.FUNCTIONS_BASE.replace(/\/$/,"") + "/" + name, {
      method: (opts&&opts.method)||"POST", headers: headers,
      body: opts&&opts.body!=null ? JSON.stringify(opts.body) : undefined, mode:"cors"
    });
    var json=null; try{ json=await res.json(); }catch(_){}
    if(!res.ok || (json&&json.ok===false)) {
      var err=new Error((json&&json.error&&json.error.message)||("请求失败 "+res.status));
      err.code=(json&&json.error&&json.error.code)||("http_"+res.status); err.status=res.status; throw err;
    }
    return json ? json.data : null;
  }
  // 安全 DOM 文本渲染（避免 innerHTML 注入）
  function setText(el, text){ if(el) el.textContent = text==null?"":String(text); }
  function safeLink(href){ try{ var u=new URL(href, location.href); return (u.protocol==="http:"||u.protocol==="https:")?u.href:"#"; }catch(_){ return "#"; } }
  window.MikidoBackend = { enabled, callFunction, setText, safeLink };
})();
