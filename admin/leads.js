// 线索模块：列表(脱敏)/详情(AAL2 才显完整)/状态/分配/备注/导出
window.Leads=(function(){
  function render(main){
    main.innerHTML="";
    var card=UI.el("div",{class:"card"});
    card.appendChild(UI.el("h3",null,"咨询线索"));
    var bar=UI.el("div",{}); bar.style.cssText="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap";
    var sel=UI.el("select"); ["","new","assigned","contacted","following_up","appointment_set","closed_won","closed_lost","invalid","spam"].forEach(function(s){ var o=UI.el("option",{value:s}, s||"全部状态"); sel.appendChild(o); });
    var refresh=UI.el("button",{class:"btn sm"},"刷新");
    var exportBtn=UI.el("button",{class:"btn sm"},"导出CSV(需MFA)");
    bar.appendChild(sel); bar.appendChild(refresh); bar.appendChild(exportBtn);
    card.appendChild(bar);
    var wrap=UI.el("div",{class:"table-wrap"}); card.appendChild(wrap); main.appendChild(card);
    async function load(){
      wrap.innerHTML="<div class='empty'>加载中…</div>";
      try{
        var d=await API.fn("admin-leads",{ action:"list", status:sel.value||undefined, limit:100 });
        var rows=d.items||[];
        if(!rows.length){ wrap.innerHTML="<div class='empty'>暂无线索</div>"; return; }
        var t=UI.el("table"); t.innerHTML="<thead><tr><th>编号</th><th>时间</th><th>城市</th><th>服务方向</th><th>状态</th><th>优先级</th><th>手机</th><th></th></tr></thead>";
        var tb=UI.el("tbody");
        rows.forEach(function(r){
          var tr=UI.el("tr");
          tr.appendChild(UI.el("td",null,r.lead_code));
          tr.appendChild(UI.el("td",null,(r.created_at||"").slice(0,16).replace("T"," ")));
          tr.appendChild(UI.el("td",null,r.city||"-"));
          tr.appendChild(UI.el("td",null,(r.service_interests||[]).join("/")));
          var st=UI.el("td"); st.appendChild(UI.el("span",{class:"badge"},r.status)); tr.appendChild(st);
          tr.appendChild(UI.el("td",null,r.priority));
          tr.appendChild(UI.el("td",null,"***"));  // 列表始终脱敏
          var act=UI.el("td"); var b=UI.el("button",{class:"btn sm"},"详情"); b.onclick=function(){ detail(r.id); }; act.appendChild(b); tr.appendChild(act);
          tb.appendChild(tr);
        });
        t.appendChild(tb); wrap.innerHTML=""; wrap.appendChild(t);
      }catch(e){ wrap.innerHTML="<div class='empty'>"+(e.message||"加载失败")+"</div>"; }
    }
    async function detail(id){
      try{
        var r=await API.fn("admin-leads",{ action:"get", id:id });
        var box=UI.el("div"); var kv=UI.el("div",{class:"kv"});
        function add(k,v){ kv.appendChild(UI.el("div",null,k)); kv.appendChild(UI.el("div",null,v==null?"-":String(v))); }
        add("编号",r.lead_code); add("状态",r.status); add("优先级",r.priority); add("城市",r.city);
        add("服务方向",(r.service_interests||[]).join("/"));
        if(r.full_contact_locked){ add("联系方式","需完成二次验证(MFA)后查看"); }
        else { add("姓名",r.name); add("手机",r.phone); add("微信",r.wechat); add("需求",r.message); add("方便时间",r.preferred_time); }
        box.appendChild(kv);
        // 操作
        var ops=UI.el("div",{}); ops.style.cssText="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap";
        ["contacted","following_up","appointment_set","closed_won","closed_lost","invalid","spam"].forEach(function(s){
          var b=UI.el("button",{class:"btn sm"}, "→"+s); b.onclick=async function(){ try{ await API.fn("admin-leads",{action:"set_status",id:id,status:s}); UI.toast("已更新状态"); }catch(e){ UI.toast(e.message||"失败"); } };
          ops.appendChild(b);
        });
        box.appendChild(ops);
        // 备注
        var nf=UI.el("div",{}); nf.style.marginTop="14px";
        var ta=UI.el("textarea"); ta.placeholder="添加内部跟进备注"; ta.style.cssText="width:100%;min-height:70px;padding:8px;border:1px solid #e6e8ec;border-radius:6px";
        var nb=UI.el("button",{class:"btn sm"},"保存备注"); nb.style.marginTop="8px";
        nb.onclick=async function(){ if(!ta.value.trim())return; try{ await API.fn("admin-leads",{action:"add_note",id:id,content:ta.value.trim()}); UI.toast("备注已保存"); ta.value=""; }catch(e){ UI.toast(e.message||"失败"); } };
        nf.appendChild(ta); nf.appendChild(nb); box.appendChild(nf);
        UI.modal("线索详情 "+r.lead_code, box);
      }catch(e){ UI.toast(e.message||"加载失败"); }
    }
    refresh.onclick=load; sel.onchange=load;
    exportBtn.onclick=async function(){
      var ok=await UI.confirm("导出将包含解密后的联系方式，且需已完成二次验证(MFA)。确认导出？"); if(!ok) return;
      try{ var d=await API.fn("admin-leads",{action:"export_csv"});
        var blob=new Blob([d.csv],{type:"text/csv;charset=utf-8"}); var a=document.createElement("a");
        a.href=URL.createObjectURL(blob); a.download="leads_export.csv"; a.click(); UI.toast("已导出 "+d.count+" 条");
      }catch(e){ UI.toast(e.message||"导出失败（可能需要 MFA / 权限）"); }
    };
    load();
  }
  return { render };
})();
