// 活动管理（editor+）。与资讯类似，调用 admin-content 的 event 动作。
window.Events=(function(){
  async function render(main){ main.innerHTML=""; var card=UI.el("div",{class:"card"}); card.appendChild(UI.el("h3",null,"活动管理"));
    var add=UI.el("button",{class:"btn sm"},"新建/编辑活动"); add.onclick=editor; card.appendChild(add);
    var wrap=UI.el("div",{class:"table-wrap"}); card.appendChild(wrap); main.appendChild(card);
    try{ var d=await API.fn("admin-content",{action:"list",type:"events"}); var rows=d.items||[];
      var t=UI.el("table"); t.innerHTML="<thead><tr><th>slug</th><th>标题</th><th>状态</th><th></th></tr></thead>"; var tb=UI.el("tbody");
      rows.forEach(function(r){ var tr=UI.el("tr"); tr.appendChild(UI.el("td",null,r.slug)); tr.appendChild(UI.el("td",null,r.title));
        var s=UI.el("td"); s.appendChild(UI.el("span",{class:"badge"},r.status)); tr.appendChild(s);
        var a=UI.el("td"); var pb=UI.el("button",{class:"btn sm"}, r.status==="published"?"下线":"发布");
        pb.onclick=async function(){ try{ await API.fn("admin-content",{action:"publish_event",slug:r.slug,publish:r.status!=="published"}); UI.toast("已更新"); render(main);}catch(e){UI.toast(e.message||"需要MFA/权限");} };
        a.appendChild(pb); tr.appendChild(a); tb.appendChild(tr); });
      t.appendChild(tb); wrap.innerHTML=""; wrap.appendChild(t);
    }catch(e){ wrap.innerHTML="<div class='empty'>"+(e.message||"加载失败")+"</div>"; }
  }
  function editor(){ var box=UI.el("div"); function f(l,id,ta){var g=UI.el("div",{class:"fg"});g.appendChild(UI.el("label",null,l));var i=UI.el(ta?"textarea":"input");i.id="e-"+id;g.appendChild(i);box.appendChild(g);}
    f("slug","slug");f("标题","title");f("类型","event_type");f("城市","city");f("摘要","excerpt");f("说明(纯文本)","body",true);
    var save=UI.el("button",{class:"btn"},"保存草稿"); save.onclick=async function(){ function v(id){var e=document.getElementById("e-"+id);return e?e.value:"";}
      try{ await API.fn("admin-content",{action:"upsert_event",event:{slug:v("slug"),title:v("title"),event_type:v("event_type"),city:v("city"),excerpt:v("excerpt"),body_text:v("body"),body_format:"plain"}}); UI.toast("已保存"); document.getElementById("modal-root").innerHTML="";}catch(e){UI.toast(e.message||"失败");} };
    box.appendChild(save); UI.modal("活动编辑",box); }
  return { render };
})();
