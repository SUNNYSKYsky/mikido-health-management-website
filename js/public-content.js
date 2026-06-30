// news.html / article.html：优先后端已发布内容，后端不可用时保留静态兜底（不可白屏）。
(function(){
  function safe(el,t){ if(el) el.textContent=t==null?"":String(t); }
  async function loadNewsList(){
    var box=document.getElementById("dynamic-news"); if(!box) return;
    if(!window.MikidoBackend || !window.MikidoBackend.enabled()) return; // 保留静态兜底
    try{
      var data=await window.MikidoBackend.callFunction("public-content?type=articles&limit=12",{ method:"GET" });
      if(!data||!data.items||!data.items.length) return;
      box.innerHTML=""; // 仅在成功获取后替换
      data.items.forEach(function(a){
        var card=document.createElement("a"); card.className="news-card fade-in visible";
        card.href="article.html?slug="+encodeURIComponent(a.slug);
        var body=document.createElement("div"); body.className="news-card-body";
        var cat=document.createElement("span"); cat.className="news-card-category"; safe(cat,a.category||"资讯");
        var h=document.createElement("h3"); h.className="news-card-title"; safe(h,a.title);
        var p=document.createElement("p"); p.className="news-card-desc"; safe(p,a.excerpt||"");
        var d=document.createElement("span"); d.className="news-card-date"; safe(d,(a.published_at||"").slice(0,10));
        body.appendChild(cat); body.appendChild(h); body.appendChild(p); body.appendChild(d); card.appendChild(body); box.appendChild(card);
      });
      var hint=document.getElementById("news-static-hint"); if(hint) hint.style.display="none";
    }catch(_){ /* 失败：保留静态内容 */ }
  }
  async function loadArticle(){
    var wrap=document.getElementById("article-wrap"); if(!wrap) return;
    var slug=new URLSearchParams(location.search).get("slug")||"";
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)){ show404(); return; }
    if(!window.MikidoBackend || !window.MikidoBackend.enabled()){ show404("内容服务未配置"); return; }
    try{
      var a=await window.MikidoBackend.callFunction("public-content?type=articles&slug="+encodeURIComponent(slug),{ method:"GET" });
      if(!a){ show404(); return; }
      safe(document.getElementById("article-title"),a.title);
      safe(document.getElementById("article-meta"),(a.category||"")+" · "+((a.published_at||"").slice(0,10)));
      // 安全渲染：纯文本按段落；不使用 innerHTML 注入
      var bodyEl=document.getElementById("article-body"); bodyEl.innerHTML="";
      String(a.body_text||"").split(/\n{2,}/).forEach(function(par){
        var p=document.createElement("p"); p.style.cssText="font-size:16px;color:var(--text-body);line-height:1.95;margin-bottom:16px;"; p.textContent=par; bodyEl.appendChild(p);
      });
      document.title=(a.seo_title||a.title)+" | 美希堂健康管理集团";
    }catch(_){ show404(); }
    function _noop(){}
  }
  function show404(msg){
    var wrap=document.getElementById("article-wrap"); if(!wrap) return;
    safe(document.getElementById("article-title"), msg||"内容不存在或已下线");
    safe(document.getElementById("article-meta"),"");
    var b=document.getElementById("article-body"); if(b){ b.innerHTML=""; var p=document.createElement("p"); p.textContent="请返回资讯列表查看其他内容。"; b.appendChild(p); }
  }
  document.addEventListener("DOMContentLoaded", function(){ loadNewsList(); loadArticle(); });
})();
