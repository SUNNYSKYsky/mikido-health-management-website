// 认证：登录 / MFA(TOTP enroll+challenge+verify) / 角色加载 / 会话(sessionStorage) / 空闲超时 / 退出
window.Auth=(function(){
  var state={ user:null, roles:[], aal:"aal1" };
  var pendingMfa=null;
  function jwtAal(token){
    try{ return JSON.parse(atob(token.split(".")[1])).aal||"aal1"; }catch(_){ return "aal1"; }
  }
  function qrToSrc(qr){
    if(!qr) return "";
    if(/^data:image\//.test(qr)) return qr;
    if(qr.indexOf("<svg")>=0) return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(qr);
    return qr;
  }
  async function refreshRolesAal(){
    var sb=API.client(); var u=await sb.auth.getUser(); state.user=u&&u.data?u.data.user:null;
    var sess=await sb.auth.getSession(); var tok=sess&&sess.data&&sess.data.session?sess.data.session.access_token:"";
    state.aal=jwtAal(tok);
    try{
      var aal=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if(aal&&aal.data&&aal.data.currentLevel) state.aal=aal.data.currentLevel;
    }catch(_){}
    // 角色经 admin-audit? 不：用 admin-leads list 受限。改为从 user_roles 读取需 private 不暴露 → 由任一 admin-* 返回。
    // 这里用 public RPC 不可行；改为调用一个轻量函数：admin-audit 仅 admin+，故用 try。
    state.roles=[]; // 角色用于 UI 显隐；后端始终再校验。通过尝试拉取来判定。
  }
  function verifiedTotpFactors(factors){
    var totp=(factors&&factors.data&&factors.data.totp)||[];
    return totp.filter(function(f){ return f.status==="verified" || f.verified_at; });
  }
  async function beginMfa(sb){
    var factors=await sb.auth.mfa.listFactors();
    if(factors.error) { var fe=new Error("MFA 配置不可用，请联系管理员。"); fe.code="mfa_unavailable"; throw fe; }
    var verified=verifiedTotpFactors(factors);
    if(verified.length>0){
      var ch=await sb.auth.mfa.challenge({ factorId: verified[0].id });
      if(ch.error) { var ce=new Error("无法发起二次验证，请稍后重试。"); ce.code="mfa_unavailable"; throw ce; }
      pendingMfa={ mode:"verify", factorId:verified[0].id, challengeId:ch.data.id };
      var e=new Error("需要动态验证码"); e.code="mfa_required"; throw e;
    }
    var en=await sb.auth.mfa.enroll({ factorType:"totp" });
    if(en.error) { var ee=new Error("无法创建 TOTP 绑定，请联系管理员。"); ee.code="mfa_unavailable"; throw ee; }
    var factorId=en.data.id;
    var ch2=await sb.auth.mfa.challenge({ factorId: factorId });
    if(ch2.error) { var he=new Error("无法发起 TOTP 验证，请稍后重试。"); he.code="mfa_unavailable"; throw he; }
    pendingMfa={ mode:"enroll", factorId:factorId, challengeId:ch2.data.id, qrSrc:qrToSrc(en.data.totp&&en.data.totp.qr_code) };
    var ne=new Error("需要完成首次 TOTP 绑定"); ne.code="mfa_enroll_required"; ne.qrSrc=pendingMfa.qrSrc; throw ne;
  }
  async function verifyPending(sb,mfaCode){
    if(!pendingMfa) { var e=new Error("请先输入邮箱和密码。"); e.code="mfa_required"; throw e; }
    var code=String(mfaCode||"").trim();
    if(!/^\d{6}$/.test(code)) { var ce=new Error("请输入 6 位动态验证码。"); ce.code="mfa_required"; throw ce; }
    var v=await sb.auth.mfa.verify({ factorId: pendingMfa.factorId, challengeId: pendingMfa.challengeId, code: code });
    if(v.error) { var ve=new Error("动态验证码错误或已过期。"); ve.code=pendingMfa.mode==="enroll"?"mfa_enroll_required":"mfa_required"; ve.qrSrc=pendingMfa.qrSrc; throw ve; }
    pendingMfa=null;
    await refreshRolesAal();
    if(state.aal!=="aal2"){
      var ae=new Error("二次验证未达到 AAL2，已阻止进入后台。"); ae.code="mfa_unavailable"; throw ae;
    }
    return state;
  }
  async function login(email,password,mfaCode){
    var sb=API.client();
    if(pendingMfa && mfaCode) return verifyPending(sb,mfaCode);
    pendingMfa=null;
    var { data, error }=await sb.auth.signInWithPassword({ email, password });
    if(error) throw new Error("邮箱或密码错误"); // 不暴露账号是否存在
    await refreshRolesAal();
    if(state.aal!=="aal2") return beginMfa(sb);
    return state;
  }
  async function current(){ var sb=API.client(); if(!sb) return null; var s=await sb.auth.getSession(); if(!s.data.session) return null; await refreshRolesAal(); return state; }
  async function logout(){ try{ await API.client().auth.signOut(); }catch(_){}
    try{ window.sessionStorage.clear(); }catch(_){} pendingMfa=null; state.user=null; state.roles=[]; state.aal="aal1"; }
  // 空闲超时
  function installIdle(onWarn,onLogout){
    var c=window.MIKIDO_ADMIN||{}; var warn=c.IDLE_WARN_MS||1200000, out=c.IDLE_LOGOUT_MS||1800000;
    var tw,to; function reset(){ clearTimeout(tw);clearTimeout(to); tw=setTimeout(onWarn,warn); to=setTimeout(onLogout,out); }
    ["click","keydown","mousemove","touchstart"].forEach(function(ev){ document.addEventListener(ev,reset,{passive:true}); });
    reset();
  }
  return { state, login, current, logout, installIdle, pending:function(){ return pendingMfa; } };
})();
