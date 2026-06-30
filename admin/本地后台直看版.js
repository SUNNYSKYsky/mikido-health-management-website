(function(){
  "use strict";

  var state = { view:"dashboard", selectedLead:null };
  var titles = {
    dashboard:["控制台","查看后台模块布局与操作流程；所有数字均为界面示例。"],
    leads:["咨询线索","查看线索列表、详情、跟进记录和操作按钮布局。"],
    articles:["资讯管理","查看资讯草稿、发布、分类和置顶管理界面。"],
    events:["活动管理","查看活动信息维护、发布与报名入口占位界面。"],
    assets:["公开素材","查看隔离素材、待审核、已发布素材的流程布局。"],
    settings:["网站设置","查看未来公开设置表单；保存不会修改真实官网。"],
    audit:["审计日志","查看审计日志列表布局；所有内容均为界面示例。"],
    status:["系统状态","查看当前直看版与未来真实后台启用事项。"],
    exit:["退出查看","当前只是本地界面预览，没有登录会话。"]
  };

  var leads = [
    ["MK-VIEW-2401","林岚","139****2048","苏州","日本高端精密体检","contact.html","待跟进","高","顾问A","2026-06-26 09:20"],
    ["MK-VIEW-2402","周宁","137****8162","杭州","健康陪跑计划","health-companion.html","已预约","中","顾问B","2026-06-26 10:45"],
    ["MK-VIEW-2403","许青","158****3721","南京","日本高尔夫健康之旅","golf.html","新咨询","中","未分配","2026-06-26 13:10"],
    ["MK-VIEW-2404","程悦","136****9017","上海","再生医疗资源咨询","japan-medical.html","跟进中","高","顾问C","2026-06-27 09:35"],
    ["MK-VIEW-2405","顾然","150****6681","无锡","慧静汇健康私享活动","huijinghui.html","已联系","低","顾问A","2026-06-27 15:08"],
    ["MK-VIEW-2406","秦安","188****4309","常州","疾病转诊与医疗协调","services.html","待跟进","高","顾问B","2026-06-28 11:26"],
    ["MK-VIEW-2407","叶澄","135****7790","宁波","医疗翻译与陪同","contact.html","已预约","中","顾问C","2026-06-28 17:40"],
    ["MK-VIEW-2408","韩舒","151****0865","合肥","家庭健康生活","family-health.html","新咨询","中","未分配","2026-06-29 09:12"],
    ["MK-VIEW-2409","陆远","186****5120","南通","日本高端精密体检","exam.html","跟进中","高","顾问A","2026-06-29 10:44"],
    ["MK-VIEW-2410","沈一","132****6438","嘉兴","健康管理主题分享","news.html","已联系","低","顾问B","2026-06-29 11:05"]
  ];

  var articles = [
    ["健康管理资料整理指南","草稿","健康管理","否","-"],
    ["日本精密体检前如何准备","已发布","日本医疗","是","2026-06-18 10:30"],
    ["家庭健康档案的年度维护","已发布","家庭健康","否","2026-06-20 14:00"],
    ["再生医疗资源咨询常见问题","草稿","医疗资源","否","-"]
  ];
  var events = [
    ["慧静汇健康私享活动","苏州","私享会","筹备中","2026-07-18"],
    ["日本高尔夫健康之旅","日本关西","旅行活动","草稿","2026-09-05"],
    ["健康管理主题分享","线上","主题分享","已发布","2026-08-12"],
    ["日本医疗资源交流活动","上海","资源交流","待审核","2026-10-21"]
  ];
  var audit = [
    ["2026-06-29 09:15","界面示例管理员","查看线索列表","咨询线索","成功"],
    ["2026-06-29 09:24","界面示例管理员","编辑资讯草稿","资讯管理","成功"],
    ["2026-06-29 10:10","界面示例管理员","审核素材","公开素材","成功"],
    ["2026-06-29 10:42","界面示例管理员","更新网站设置","网站设置","成功"],
    ["2026-06-29 11:03","界面示例管理员","导出 CSV 按钮预览","咨询线索","未保存"]
  ];

  function el(tag, attrs, text){
    var node = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function(key){
      if(key === "class") node.className = attrs[key];
      else if(key === "html") node.innerHTML = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    if(text != null) node.textContent = text;
    return node;
  }
  function toast(msg){
    var t = document.getElementById("toast");
    t.textContent = msg || "当前为本地直看版，操作不会保存。";
    t.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function(){ t.classList.remove("show"); }, 2400);
  }
  function actionButton(text, cls){
    var b = el("button",{class:"btn " + (cls||"secondary"), type:"button"}, text);
    b.addEventListener("click", function(){ toast("当前为本地直看版，操作不会保存。"); });
    return b;
  }
  function setTitle(view){
    var data = titles[view] || titles.dashboard;
    document.getElementById("page-title").textContent = data[0];
    document.getElementById("page-subtitle").textContent = data[1];
  }
  function render(){
    setTitle(state.view);
    var app = document.getElementById("app");
    app.innerHTML = "";
    if(state.view === "dashboard") renderDashboard(app);
    else if(state.view === "leads") renderLeads(app);
    else if(state.view === "articles") renderArticles(app);
    else if(state.view === "events") renderEvents(app);
    else if(state.view === "assets") renderAssets(app);
    else if(state.view === "settings") renderSettings(app);
    else if(state.view === "audit") renderAudit(app);
    else if(state.view === "status") renderStatus(app);
    else if(state.view === "exit") renderExit(app);
    app.focus();
  }
  function renderDashboard(root){
    var stats = [
      ["今日咨询","12","界面示例"],
      ["本周新增咨询","48","界面示例"],
      ["待跟进","19","界面示例"],
      ["已预约沟通","7","界面示例"],
      ["已发布资讯","16","界面示例"],
      ["即将开始活动","4","界面示例"],
      ["待审核素材","9","界面示例"],
      ["系统状态","未连接","界面示例"]
    ];
    var grid = el("section",{class:"grid stats"});
    stats.forEach(function(s){
      var c = el("div",{class:"card stat"});
      c.appendChild(el("label",null,s[0]));
      c.appendChild(el("strong",null,s[1]));
      c.appendChild(el("span",null,s[2]));
      grid.appendChild(c);
    });
    root.appendChild(grid);
    var wrap = el("section",{class:"grid two-col", style:"margin-top:18px"});
    wrap.appendChild(panel("今日待处理", table(["事项","模块","状态"], [
      ["查看新咨询","咨询线索","待处理"],
      ["审核公开素材","公开素材","待处理"],
      ["发布健康管理文章","资讯管理","界面预览"],
      ["确认活动信息","活动管理","界面预览"]
    ])));
    wrap.appendChild(panel("本地直看版边界", noticeList([
      "不连接 Supabase",
      "不读取真实数据库",
      "不保存任何操作",
      "不用于正式业务"
    ])));
    root.appendChild(wrap);
  }
  function renderLeads(root){
    var layout = el("section",{class:"grid two-col"});
    var list = el("div",{class:"card"});
    var title = el("div",{class:"panel-title"});
    title.appendChild(el("h2",null,"咨询线索列表"));
    var acts = el("div",{class:"actions"});
    acts.appendChild(actionButton("导出 CSV","ghost"));
    acts.appendChild(actionButton("新建线索"));
    title.appendChild(acts);
    list.appendChild(title);
    list.appendChild(table(["咨询编号","姓名","手机号","城市","服务方向","来源页面","状态","优先级","负责人","创建时间","操作"], leads.map(function(r,idx){
      return r.concat(["查看"]);
    }), function(tr, row, idx){
      tr.querySelector("td:last-child").innerHTML = "";
      var b = el("button",{class:"btn secondary", type:"button"},"查看");
      b.addEventListener("click", function(){ state.selectedLead = idx; render(); });
      tr.querySelector("td:last-child").appendChild(b);
    }));
    layout.appendChild(list);
    layout.appendChild(renderLeadDetail());
    root.appendChild(layout);
  }
  function renderLeadDetail(){
    var idx = state.selectedLead == null ? 0 : state.selectedLead;
    var r = leads[idx];
    var card = el("aside",{class:"card"});
    var head = el("div",{class:"panel-title"});
    head.appendChild(el("h2",null,"线索详情"));
    var actions = el("div",{class:"actions"});
    actions.appendChild(actionButton("保存","secondary"));
    actions.appendChild(actionButton("分配"));
    head.appendChild(actions);
    card.appendChild(head);
    var dl = el("dl",{class:"detail-list"});
    [["咨询编号",r[0]],["姓名",r[1]],["手机号",r[2]],["城市",r[3]],["服务方向",r[4]],["来源页面",r[5]],["状态",r[6]],["负责人",r[8]]].forEach(function(pair){
      dl.appendChild(el("dt",null,pair[0]));
      dl.appendChild(el("dd",null,pair[1]));
    });
    card.appendChild(dl);
    card.appendChild(el("hr"));
    card.appendChild(el("h3",null,"跟进记录"));
    card.appendChild(noticeList(["已电话沟通服务方向（界面示例）","已预约资料整理时间（界面示例）","待确认下一次沟通安排（界面示例）"]));
    card.appendChild(el("h3",null,"标签"));
    card.appendChild(el("p",{html:'<span class="badge warn">高意向</span> <span class="badge">需回访</span> <span class="badge good">已同意联系</span>'}));
    card.appendChild(el("h3",null,"操作时间线"));
    var tl = el("div",{class:"timeline"});
    [["创建线索","系统收到表单并生成编号"],["分配负责人","顾问接手跟进"],["更新状态","状态改为待跟进"]].forEach(function(item){
      tl.appendChild(el("div",{class:"timeline-item", html:"<strong>"+item[0]+"</strong><span>"+item[1]+" · 界面示例</span>"}));
    });
    card.appendChild(tl);
    return card;
  }
  function renderArticles(root){
    root.appendChild(moduleTable("资讯管理", ["标题","状态","分类","置顶","发布时间","操作"], articles.map(function(r){ return r.concat(["编辑 / 发布"]); }), ["新建资讯","批量预览"]));
  }
  function renderEvents(root){
    root.appendChild(moduleTable("活动管理", ["活动名称","城市","类型","状态","计划时间","操作"], events.map(function(r){ return r.concat(["编辑 / 发布"]); }), ["新建活动","预览报名页"]));
  }
  function renderAssets(root){
    var flow = el("section",{class:"asset-flow"});
    [["隔离素材区","素材上传后先进入隔离区，等待人工确认。"],["待审核","检查尺寸、用途、版权与公开范围。"],["已发布公开素材","仅展示确认可公开的素材。"]].forEach(function(item){
      var c = el("div",{class:"asset-card"});
      c.appendChild(el("div",{class:"asset-thumb"},item[0]));
      c.appendChild(el("div",{html:"<strong>"+item[0]+"</strong><p class='section-note'>"+item[1]+"</p>"}));
      flow.appendChild(c);
    });
    var card = panel("公开素材流程", flow);
    card.querySelector(".panel-title").appendChild(actionButton("上传素材"));
    root.appendChild(card);
    root.appendChild(panel("安全边界", noticeList(["不读取原始未打码证书","不读取客户资料","不读取内部报价","不读取私人二维码或敏感文件"])));
  }
  function renderSettings(root){
    var card = el("section",{class:"card"});
    var title = el("div",{class:"panel-title"});
    title.appendChild(el("h2",null,"网站公开设置"));
    title.appendChild(actionButton("保存设置"));
    card.appendChild(title);
    var form = el("div",{class:"form-grid"});
    [
      ["页脚版权","© 2026 美希堂健康管理集团"],
      ["默认 SEO 标题","美希堂健康管理集团"],
      ["默认 SEO 描述","高端健康管理与日本医疗资源咨询"],
      ["联系表单说明","工作人员将根据需求与您进一步沟通。"],
      ["网站公告","本区域为公告占位。"],
      ["公开联系方式占位","请由正式后台配置。"]
    ].forEach(function(f){
      var field = el("div",{class:"field"});
      field.appendChild(el("label",null,f[0]));
      field.appendChild(el("input",{value:f[1]}));
      form.appendChild(field);
    });
    card.appendChild(form);
    root.appendChild(card);
  }
  function renderAudit(root){
    root.appendChild(moduleTable("审计日志", ["时间","账号","动作","模块","结果"], audit, ["筛选","导出预览"]));
  }
  function renderStatus(root){
    var rows = [
      ["后台界面","可查看","good"],
      ["Supabase","未连接","bad"],
      ["真实数据库","未连接","bad"],
      ["真实管理员","未创建","warn"],
      ["TOTP","未启用","warn"],
      ["真实咨询表单","未启用","warn"],
      ["正式上线","未完成","bad"],
      ["当前用途","仅本机查看后台功能和界面","good"]
    ];
    var card = el("section",{class:"card"});
    card.appendChild(el("div",{class:"panel-title", html:"<h2>系统状态</h2>"}));
    var list = el("div",{class:"status-list"});
    rows.forEach(function(r){
      list.appendChild(el("div",{class:"status-row", html:"<strong>"+r[0]+"</strong><span class='badge "+r[2]+"'>"+r[1]+"</span>"}));
    });
    card.appendChild(list);
    root.appendChild(card);
    root.appendChild(panel("未来真正启用时需要做的事项", noticeList(["Docker Desktop","Supabase CLI","本地或云端 Supabase","数据库迁移","管理员账号","TOTP MFA","表单对接","真实权限验证","正式域名和 HTTPS"])));
  }
  function renderExit(root){
    var box = el("section",{class:"empty-state"});
    box.appendChild(el("div",{html:"<h2>已退出本地查看状态</h2><p class='section-note'>没有登录会话，也没有连接任何真实后台服务。</p>"}));
    var btn = el("button",{class:"btn", type:"button"},"重新进入控制台");
    btn.addEventListener("click", function(){ state.view="dashboard"; syncNav(); render(); });
    box.appendChild(btn);
    root.appendChild(box);
  }
  function moduleTable(title, headers, rows, buttons){
    var card = el("section",{class:"card"});
    var top = el("div",{class:"panel-title"});
    top.appendChild(el("h2",null,title));
    var actions = el("div",{class:"actions"});
    (buttons||[]).forEach(function(b){ actions.appendChild(actionButton(b)); });
    top.appendChild(actions);
    card.appendChild(top);
    card.appendChild(table(headers, rows, function(tr){
      var cell = tr.querySelector("td:last-child");
      if(cell){
        cell.innerHTML = "";
        cell.appendChild(actionButton("操作","secondary"));
      }
    }));
    return card;
  }
  function panel(title, content){
    var card = el("section",{class:"card"});
    card.appendChild(el("div",{class:"panel-title", html:"<h2>"+title+"</h2>"}));
    card.appendChild(content);
    return card;
  }
  function table(headers, rows, rowHook){
    var wrap = el("div",{class:"table-wrap"});
    var tbl = el("table");
    var thead = el("thead");
    var hr = el("tr");
    headers.forEach(function(h){ hr.appendChild(el("th",null,h)); });
    thead.appendChild(hr);
    tbl.appendChild(thead);
    var tbody = el("tbody");
    rows.forEach(function(row, idx){
      var tr = el("tr");
      row.forEach(function(cell){ tr.appendChild(el("td",null,cell)); });
      tbody.appendChild(tr);
      if(rowHook) rowHook(tr,row,idx);
    });
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);
    return wrap;
  }
  function noticeList(items){
    var ul = el("ul",{class:"section-note"});
    items.forEach(function(item){ ul.appendChild(el("li",null,item)); });
    return ul;
  }
  function syncNav(){
    Array.prototype.forEach.call(document.querySelectorAll(".side-nav button"), function(btn){
      btn.classList.toggle("active", btn.getAttribute("data-view") === state.view);
    });
  }
  document.getElementById("side-nav").addEventListener("click", function(e){
    var btn = e.target.closest("button[data-view]");
    if(!btn) return;
    var view = btn.getAttribute("data-view");
    if(view === "site"){
      window.location.href = "../index.html";
      return;
    }
    state.view = view;
    syncNav();
    document.querySelector(".sidebar").classList.remove("open");
    render();
  });
  document.getElementById("menu-btn").addEventListener("click", function(){
    document.querySelector(".sidebar").classList.toggle("open");
  });
  render();
})();
