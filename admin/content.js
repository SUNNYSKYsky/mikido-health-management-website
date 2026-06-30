// 资讯管理（editor+）：列表 + 发布/下线（发布需 MFA）。正文仅纯文本/受限 Markdown，后端再清洗。
window.Content=(function(){
  function render(main){ list(main,"articles","资讯管理"); }
  async function list(main,type,title){
    main.innerHTML=""; var card=UI.el("div",{class:"card"}); card.appendChild(UI.el("h3",null,title));
    var add=UI.el("button",{class:"btn sm"},"新建/编辑"); add.onclick=function(){ editor(type); }; card.appendChild(add);
    var wrap=UI.el("div",{class:"table-wrap"}); card.appendChild(wrap); main.appendChild(card);
    try{ var d=await API.fn("admin-content",{action:"list",type:type}); var rows=d.items||[];
      var t=UI.el("table"); t.innerHTML="<thead><tr><th>slug</th><th>标题</th><th>状态</th><th></th></tr></thead>"; var tb=UI.el("tbody");
      rows.forEach(function(r){ var tr=UI.el("tr"); tr.appendChild(UI.el("td",null,r.slug)); tr.appendChild(UI.el("td",null,r.title));
        var s=UI.el("td"); s.appendChild(UI.el("span",{class:"badge"},r.status)); tr.appendChild(s);
        var a=UI.el("td"); var pb=UI.el("button",{class:"btn sm"}, r.status==="published"?"下线":"发布");
        pb.onclick=async function(){ try{ await API.fn("admin-content",{action:"publish_article",slug:r.slug,publish:r.status!=="published"}); UI.toast("已更新"); render(main);}catch(e){UI.toast(e.message||"需要MFA/权限");} };
        a.appendChild(pb); tr.appendChild(a); tb.appendChild(tr); });
      t.appendChild(tb); wrap.innerHTML=""; wrap.appendChild(t);
    }catch(e){ wrap.innerHTML="<div class='empty'>"+(e.message||"加载失败")+"</div>"; }
  }
  function editor(type){ var box=UI.el("div"); function f(label,id,ta){ var g=UI.el("div",{class:"fg"}); g.appendChild(UI.el("label",null,label)); var i=UI.el(ta?"textarea":"input"); i.id="c-"+id; g.appendChild(i); box.appendChild(g); return i; }
    f("slug(小写字母数字连字符)","slug"); f("标题","title"); f("分类","category"); f("摘要","excerpt"); f("正文(纯文本)","body",true);
    var save=UI.el("button",{class:"btn"},"保存草稿"); save.onclick=async function(){ try{
      await API.fn("admin-content",{action:"upsert_article",article:{ slug:val("slug"),title:val("title"),category:val("category"),excerpt:val("excerpt"),body_text:val("body"),body_format:"plain" }});
      UI.toast("已保存草稿"); document.getElementById("modal-root").innerHTML=""; }catch(e){ UI.toast(e.message||"保存失败"); } };
    box.appendChild(save); UI.modal("资讯编辑",box);
    function val(id){ var e=document.getElementById("c-"+id); return e?e.value:""; }
  }
  return { render };
})();
