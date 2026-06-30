// 统一 UI：toast / confirm / modal（不使用浏览器原生 alert 作为主交互）
window.UI=(function(){
  function toast(msg,ms){ var t=document.getElementById("toast"); t.textContent=msg; t.classList.add("show"); setTimeout(function(){t.classList.remove("show");}, ms||2600); }
  function confirm(message){ return new Promise(function(res){
    var root=document.getElementById("modal-root");
    root.innerHTML="";
    var bg=document.createElement("div"); bg.className="modal-bg";
    var m=document.createElement("div"); m.className="modal";
    var p=document.createElement("p"); p.textContent=message; p.style.cssText="font-size:16px;margin:0 0 18px";
    var bar=document.createElement("div"); bar.style.cssText="display:flex;gap:10px;justify-content:flex-end";
    var no=document.createElement("button"); no.className="btn ghost"; no.style.color="#333"; no.style.borderColor="#ccc"; no.textContent="取消";
    var yes=document.createElement("button"); yes.className="btn danger"; yes.textContent="确认";
    no.onclick=function(){root.innerHTML="";res(false);}; yes.onclick=function(){root.innerHTML="";res(true);};
    bar.appendChild(no); bar.appendChild(yes); m.appendChild(p); m.appendChild(bar); bg.appendChild(m); root.appendChild(bg);
    yes.focus();
  }); }
  function modal(title, contentEl){ var root=document.getElementById("modal-root"); root.innerHTML="";
    var bg=document.createElement("div"); bg.className="modal-bg";
    var m=document.createElement("div"); m.className="modal"; m.style.width="560px";
    var h=document.createElement("h3"); h.textContent=title; h.style.cssText="margin:0 0 14px;color:#071D35";
    var close=document.createElement("button"); close.className="btn ghost"; close.style.cssText="float:right;color:#333;border-color:#ccc;margin-top:-40px"; close.textContent="关闭";
    close.onclick=function(){root.innerHTML="";};
    m.appendChild(h); m.appendChild(contentEl); m.appendChild(close); bg.appendChild(m); root.appendChild(bg);
    bg.addEventListener("click",function(e){ if(e.target===bg) root.innerHTML=""; });
  }
  function el(tag, attrs, text){ var e=document.createElement(tag); if(attrs) for(var k in attrs){ if(k==="class")e.className=attrs[k]; else e.setAttribute(k,attrs[k]); } if(text!=null) e.textContent=text; return e; }
  return { toast, confirm, modal, el };
})();
