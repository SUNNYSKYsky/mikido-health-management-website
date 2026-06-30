// 作品集展示模式：联系表单仅做前端交互演示，不调用任何后端/API，不提交、不保存任何信息。
(function(){document.addEventListener("DOMContentLoaded",function(){
  var f=document.getElementById("mikido-lead-form"); if(!f) return;
  var s=document.getElementById("lead-form-status");
  f.addEventListener("submit",function(e){e.preventDefault();
    if(s){s.className="lead-status lead-status-success";s.textContent="这是作品集展示页面，当前不会提交或保存任何信息。";}});
});})();
