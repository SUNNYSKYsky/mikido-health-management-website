// 公开设置（admin+）：仅可放公开信息，禁敏感键。
window.Settings=(function(){
  async function render(main){ main.innerHTML=""; var card=UI.el("div",{class:"card"}); card.appendChild(UI.el("h3",null,"网站公开设置"));
    card.appendChild(UI.el("p",{class:"muted"},"禁止存放密码/密钥/Token/私人手机号/未确认资质号。"));
    var wrap=UI.el("div",{class:"table-wrap"}); card.appendChild(wrap); main.appendChild(card);
    try{ var d=await API.fn("admin-settings",{action:"list"}); var rows=d.items||[];
      var t=UI.el("table"); t.innerHTML="<thead><tr><th>键</th><th>公开</th><th>值</th></tr></thead>"; var tb=UI.el("tbody");
      rows.forEach(function(r){ var tr=UI.el("tr"); tr.appendChild(UI.el("td",null,r.key)); tr.appendChild(UI.el("td",null,r.is_public?"是":"否")); tr.appendChild(UI.el("td",null,JSON.stringify(r.value))); tb.appendChild(tr); });
      t.appendChild(tb); wrap.innerHTML=""; wrap.appendChild(t);
    }catch(e){ wrap.innerHTML="<div class='empty'>"+(e.message||"加载失败（需要管理员）")+"</div>"; }
  }
  return { render };
})();
