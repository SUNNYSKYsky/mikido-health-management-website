// 后台主控：守卫 / 路由 / 标签 / 空闲超时
(function(){
  var TABS=[
    {id:"dashboard",label:"控制台"},{id:"leads",label:"咨询线索"},{id:"content",label:"资讯"},
    {id:"events",label:"活动"},{id:"assets",label:"素材"},{id:"settings",label:"公开设置"},{id:"audit",label:"审计日志"}
  ];
  function show(view){ document.getElementById("login-view").hidden=view!=="login"; document.getElementById("app-view").hidden=view!=="app"; }
  function status(msg,err){ var s=document.getElementById("login-status"); s.textContent=msg||""; s.className="status "+(err?"err":"ok"); }

  document.addEventListener("DOMContentLoaded", async function(){
    if(!window.API || !API.configured()){ show("login"); status("后台未配置（缺少 config.js / Supabase 公开配置），请联系管理员完成配置后再登录。",true);
      var f=document.getElementById("login-form"); if(f) f.addEventListener("submit",function(e){e.preventDefault(); status("后台尚未配置，无法登录。",true);}); return; }
    var sess=await Auth.current();
    if(sess && sess.user && sess.aal==="aal2"){ enterApp(); }
    else {
      if(sess && sess.user){ await Auth.logout(); }
      show("login"); bindLogin();
      if(sess && sess.user) status("会话未完成二次验证，请重新登录并完成 TOTP。",true);
    }
  });

  function bindLogin(){
    var f=document.getElementById("login-form");
    f.addEventListener("submit", async function(e){ e.preventDefault();
      var email=document.getElementById("email").value.trim(); var pwd=document.getElementById("password").value;
      var mfa=document.getElementById("mfa").value.trim();
      status("正在登录…");
      try{ await Auth.login(email,pwd,mfa||null); enterApp(); }
      catch(err){
        if(err.code==="mfa_enroll_required"){
          var pending=Auth.pending&&Auth.pending();
          showMfaEnroll(err.qrSrc || (pending&&pending.qrSrc));
          status("请先完成 TOTP 绑定，再输入动态验证码。",true);
        } else if(err.code==="mfa_required"){
          showMfaChallenge();
          status("请输入动态验证码后继续。",true);
        } else if(err.code==="mfa_unavailable"){
          showMfaChallenge();
          status(err.message||"MFA 不可用，已阻止进入后台。",true);
        } else status(err.message||"登录失败",true);
      }
    });
  }
  function showMfaChallenge(){
    document.getElementById("mfa-fg").hidden=false;
    var help=document.getElementById("mfa-help"); if(help){ help.hidden=false; help.textContent="二次验证通过后才会进入后台。"; }
    var enroll=document.getElementById("mfa-enroll"); if(enroll) enroll.hidden=true;
  }
  function showMfaEnroll(qrSrc){
    showMfaChallenge();
    var enroll=document.getElementById("mfa-enroll"); var img=document.getElementById("mfa-qr");
    if(enroll&&img&&qrSrc){ img.src=qrSrc; enroll.hidden=false; }
  }

  function enterApp(){
    if(Auth.state.aal!=="aal2"){ show("login"); status("AAL2 未完成，禁止进入后台。",true); return; }
    show("app");
    document.getElementById("acct").textContent=(Auth.state.user&&Auth.state.user.email)||"";
    var tabsEl=document.getElementById("tabs"); tabsEl.innerHTML="";
    TABS.forEach(function(t){ var a=document.createElement("a"); a.textContent=t.label; a.href="#"+t.id; tabsEl.appendChild(a); });
    document.getElementById("logout-btn").onclick=async function(){ await Auth.logout(); location.reload(); };
    Auth.installIdle(function(){ UI.toast("您已 20 分钟无操作，10 分钟后将自动退出。",4000); },
                     async function(){ await Auth.logout(); location.reload(); });
    window.addEventListener("hashchange", route); route();
  }

  function route(){
    var id=(location.hash||"#dashboard").slice(1); var main=document.getElementById("main");
    document.querySelectorAll("#tabs a").forEach(function(a){ a.classList.toggle("active", a.getAttribute("href")==="#"+id); });
    try{
      if(id==="leads") return Leads.render(main);
      if(id==="content") return Content.render(main);
      if(id==="events") return Events.render(main);
      if(id==="assets") return Assets.render(main);
      if(id==="settings") return Settings.render(main);
      if(id==="audit") return Audit.render(main);
      // dashboard
      main.innerHTML="";
      var c=UI.el("div",{class:"card"}); c.appendChild(UI.el("h3",null,"控制台"));
      c.appendChild(UI.el("p",{class:"muted"},"当前账号："+((Auth.state.user&&Auth.state.user.email)||"")+"　会话级别(AAL)："+Auth.state.aal));
      c.appendChild(UI.el("p",null,"请从上方标签进入各模块。高风险操作（导出、查看完整联系方式、删除/恢复、发布）需完成二次验证(MFA / AAL2)。"));
      main.appendChild(c);
    }catch(e){ main.innerHTML="<div class='empty'>无权限或加载失败：仅授权角色可访问该模块。</div>"; }
  }
})();
