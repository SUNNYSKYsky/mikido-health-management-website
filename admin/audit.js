// 审计日志（admin+，只读）
window.Audit=(function(){
  async function render(main){ main.innerHTML=""; var card=UI.el("div",{class:"card"}); card.appendChild(UI.el("h3",null,"操作审计日志"));
    var wrap=UI.el("div",{class:"table-wrap"}); card.appendChild(wrap); main.appendChild(card);
    try{ var d=await API.fn("admin-audit",{}); var rows=d.items||[];
      var t=UI.el("table"); t.innerHTML="<thead><tr><th>时间</th><th>操作</th><th>对象</th><th>操作人</th></tr></thead>"; var tb=UI.el("tbody");
      rows.forEach(function(r){ var tr=UI.el("tr"); tr.appendChild(UI.el("td",null,(r.created_at||"").slice(0,19).replace("T"," "))); tr.appendChild(UI.el("td",null,r.action)); tr.appendChild(UI.el("td",null,(r.entity_type||"")+" "+(r.entity_id||""))); tr.appendChild(UI.el("td",null,r.actor_id||"")); tb.appendChild(tr); });
      t.appendChild(tb); wrap.innerHTML=""; wrap.appendChild(t);
    }catch(e){ wrap.innerHTML="<div class='empty'>"+(e.message||"加载失败（需要管理员）")+"</div>"; }
  }
  return { render };
})();
