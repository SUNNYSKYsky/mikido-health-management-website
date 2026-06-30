// 素材管理（editor+）：列出隔离区 + 发布(需MFA)。上传需后端签名URL（此处提供列表/发布/拒绝入口）。
window.Assets=(function(){
  async function render(main){ main.innerHTML=""; var card=UI.el("div",{class:"card"}); card.appendChild(UI.el("h3",null,"公开素材（隔离区→审核发布）"));
    card.appendChild(UI.el("p",{class:"muted"},"仅 jpg/png/webp，≤5MB；发布前请人工确认图片不含二维码/证书编号/金额/会员编号/私人联系方式与 EXIF 元数据（当前环境不自动清理）。"));
    var wrap=UI.el("div",{class:"table-wrap"}); card.appendChild(wrap); main.appendChild(card);
    try{ var d=await API.fn("admin-assets",{action:"list_quarantine"}); var rows=d.items||[];
      if(!rows.length){ wrap.innerHTML="<div class='empty'>隔离区暂无待审核素材</div>"; return; }
      var t=UI.el("table"); t.innerHTML="<thead><tr><th>文件</th><th></th></tr></thead>"; var tb=UI.el("tbody");
      rows.forEach(function(r){ var tr=UI.el("tr"); tr.appendChild(UI.el("td",null,r.name));
        var a=UI.el("td"); var pub=UI.el("button",{class:"btn sm"},"发布"); pub.onclick=async function(){ var ok=await UI.confirm("确认该图片已人工核查、可公开发布？"); if(!ok)return; try{ await API.fn("admin-assets",{action:"publish",path:r.name}); UI.toast("已发布"); }catch(e){UI.toast(e.message||"需要MFA/权限");} };
        var rej=UI.el("button",{class:"btn sm danger"},"删除"); rej.onclick=async function(){ var ok=await UI.confirm("确认从隔离区删除？"); if(!ok)return; try{ await API.fn("admin-assets",{action:"reject",path:r.name}); UI.toast("已删除"); render(main);}catch(e){UI.toast(e.message||"失败");} };
        a.appendChild(pub); a.appendChild(rej); tr.appendChild(a); tb.appendChild(tr); });
      t.appendChild(tb); wrap.innerHTML=""; wrap.appendChild(t);
    }catch(e){ wrap.innerHTML="<div class='empty'>"+(e.message||"加载失败")+"</div>"; }
  }
  return { render };
})();
