// contact 表单逻辑：读取 ?interest= 预选；校验；防重复(60s)；状态反馈；后端未配置优雅降级。
(function(){
  function $(s,root){ return (root||document).querySelector(s); }
  function $all(s,root){ return Array.prototype.slice.call((root||document).querySelectorAll(s)); }
  function uuid(){ return (crypto.randomUUID?crypto.randomUUID():(Date.now()+"-"+Math.random().toString(16).slice(2))); }
  function isLocalMode(){ return !!(window.MIKIDO_BACKEND && window.MIKIDO_BACKEND.ENVIRONMENT==="local" && window.MIKIDO_BACKEND.TEST_MARKER); }
  function hasForbiddenSensitiveText(s){ return /(病历|检查报告|诊断书|身份证|银行卡|银行账号|护照号|身份证号)/.test(String(s||"")); }

  document.addEventListener("DOMContentLoaded", function(){
    var form = $("#mikido-lead-form"); if(!form) return;
    var statusEl = $("#lead-form-status");
    var submitBtn = $("#lead-submit-btn");
    var idemKey = uuid();
    var localMode = isLocalMode();
    var localMarker = localMode ? String(window.MIKIDO_BACKEND.TEST_MARKER) : "";
    if(localMode){
      var warn=document.createElement("div");
      warn.className="lead-status lead-status-warning";
      warn.style.cssText="background:#fff7e6;border:1px solid rgba(200,169,106,.45);border-radius:8px;padding:10px 12px;margin:0 0 14px;color:#6b4f12;font-size:14px;line-height:1.7;";
      warn.textContent="本页正在本机 Local Supabase 测试环境运行；请勿提交真实客户资料，提交内容会标记为 "+localMarker+"。";
      form.insertBefore(warn, form.children[2] || form.firstChild);
    }

    // 预选 interest
    try{
      var params=new URLSearchParams(location.search); var interest=params.get("interest");
      if(interest){ var map={
        "日本高端精密体检":"日本高端精密体检","日本精密体检":"日本高端精密体检","健康陪跑计划":"健康陪跑计划",
        "慧静汇活动":"慧静汇健康私享活动","慧静汇":"慧静汇健康私享活动","日本高尔夫健康之旅":"日本高尔夫健康之旅",
        "再生医疗资源咨询":"再生医疗资源咨询","医疗翻译与陪同":"医疗翻译与陪同","疾病转诊与医疗协调":"疾病转诊与医疗协调"};
        var target=map[interest]||interest;
        $all('input[name="service_interests"]').forEach(function(cb){ if(cb.value===target) cb.checked=true; });
      }
    }catch(_){}

    var lastSubmit=0;
    function setStatus(type,msg){
      if(!statusEl) return;
      statusEl.setAttribute("role","status"); statusEl.setAttribute("aria-live","polite");
      statusEl.className="lead-status lead-status-"+type; statusEl.textContent=msg;
    }

    form.addEventListener("submit", async function(e){
      e.preventDefault();
      var now=Date.now();
      if(now-lastSubmit<60000){ setStatus("error","您操作过于频繁，请 60 秒后再试。"); return; }
      // 收集
      var interests=$all('input[name="service_interests"]:checked').map(function(c){return c.value;});
      var data={
        name:($("#lead-name")||{}).value||"", phone:($("#lead-phone")||{}).value||"",
        wechat:($("#lead-wechat")||{}).value||"", city:($("#lead-city")||{}).value||"",
        service_interests:interests, preferred_contact:($("#lead-pc")||{}).value||null,
        preferred_time:($("#lead-time")||{}).value||"", message:($("#lead-msg")||{}).value||"",
        privacy_consent: $("#lead-privacy")?$("#lead-privacy").checked:false,
        contact_consent: $("#lead-contact-consent")?$("#lead-contact-consent").checked:false,
        honeypot: ($("#lead-company")||{}).value||"", idempotency_key:idemKey,
        source_page: location.pathname, landing_page: location.href, source_channel:localMode?localMarker:"website",
        referrer: document.referrer||"", browser_language: navigator.language||"",
        utm:{}, privacy_version:localMode?localMarker:"v1", local_test_only:localMode
      };
      // 前端基本校验（后端仍会再校验）
      if(data.name.trim().length<2){ setStatus("error","请填写姓名（2-30字）。"); return; }
      if(!/^1[3-9]\d{9}$/.test(data.phone.trim())){ setStatus("error","请填写正确的手机号。"); return; }
      if(interests.length===0){ setStatus("error","请至少选择一个服务方向。"); return; }
      if(!data.privacy_consent){ setStatus("error","请阅读并同意隐私政策。"); return; }
      if(!data.contact_consent){ setStatus("error","请同意工作人员与您联系。"); return; }
      if(hasForbiddenSensitiveText([data.name,data.wechat,data.city,data.preferred_time,data.message].join(" "))){
        setStatus("error","请勿提交病历、检查报告、身份证、银行卡等敏感资料。");
        return;
      }

      if(!window.MikidoBackend || !window.MikidoBackend.enabled()){
        setStatus("error","咨询系统正在配置中，您可通过页面上方二维码或联系方式与我们沟通。");
        return;
      }
      submitBtn && (submitBtn.disabled=true);
      setStatus("loading","正在提交，请稍候…");
      try{
        var res=await window.MikidoBackend.callFunction("submit-lead",{ body:data });
        lastSubmit=Date.now();
        setStatus("success","已收到您的咨询申请，咨询编号："+(res&&res.lead_code?res.lead_code:"")+"。工作人员将尽快与您联系。");
        form.reset(); idemKey=uuid();
      }catch(err){
        if(err.code==="rate_limited") setStatus("error","提交过于频繁，请稍后再试。");
        else if(err.code==="unconfigured") setStatus("error","咨询系统正在配置中，请通过页面联系方式与我们沟通。");
        else setStatus("error","提交失败，请稍后重试或通过页面联系方式与我们沟通。");
      }finally{ submitBtn && (submitBtn.disabled=false); }
    });
  });
})();
