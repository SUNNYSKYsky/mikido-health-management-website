// admin-assets：素材隔离与发布审核。上传到 assets-quarantine，审核后复制到 public-site-assets。
// 限制：jpg/jpeg/png/webp，<=5MB，校验 MIME 与魔数；禁 SVG/PDF/Office/压缩包/可执行。
import { corsHeaders, originAllowed } from "../_shared/cors.ts";
import { ok, fail, readJson, cid } from "../_shared/http.ts";
import { getAuthContext, rolesOf, hasAny, serviceClient, audit } from "../_shared/roles.ts";

const ACTIONS=["sign_upload","list_quarantine","publish","reject"];
const MIME=["image/jpeg","image/png","image/webp"];
function magicOk(b64head:string){ // 校验前几字节魔数
  const bin=atob(b64head); const b=[...bin].map(c=>c.charCodeAt(0));
  const jpg=b[0]===0xFF&&b[1]===0xD8; const png=b[0]===0x89&&b[1]===0x50&&b[2]===0x4E&&b[3]===0x47;
  const webp=b[0]===0x52&&b[1]===0x49&&b[2]===0x46&&b[3]===0x46; return jpg||png||webp;
}
Deno.serve(async (req)=>{
  const ch=corsHeaders(req.headers.get("Origin")); const correlation=cid();
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:ch});
  if(!originAllowed(req.headers.get("Origin"))) return fail(403,"origin_denied","来源不被允许",ch,correlation);
  const auth=await getAuthContext(req); if(!auth) return fail(401,"unauthorized","请先登录",ch,correlation);
  const roles=await rolesOf(auth.userId);
  if(!hasAny(roles,["superadmin","admin","editor"])) return fail(403,"forbidden","无权限",ch,correlation);
  const aal2=auth.aal==="aal2";
  let body:any; try{body=await readJson(req);}catch(e:any){return fail(400,e.code??"bad_request",e.message??"错误",ch,correlation);}
  const action=String(body.action??""); if(!ACTIONS.includes(action)) return fail(400,"bad_action","操作不合法",ch,correlation);
  const sb=serviceClient();
  try{
    if(action==="sign_upload"){
      const mime=String(body.mime??""); const size=parseInt(body.size??"0",10)||0;
      if(!MIME.includes(mime)) return fail(400,"bad_mime","仅支持 jpg/png/webp",ch,correlation);
      if(size>5*1024*1024) return fail(400,"too_large","单文件不超过 5MB",ch,correlation);
      if(body.magic_head && !magicOk(String(body.magic_head))) return fail(400,"bad_magic","文件类型校验失败",ch,correlation);
      const ext = mime==="image/png"?"png":mime==="image/webp"?"webp":"jpg";
      const now=new Date(); const path=`${now.getFullYear()}/${String(now.getMonth()+1).padStart(2,"0")}/${body.kind??"misc"}/${crypto.randomUUID()}.${ext}`;
      const { data, error } = await sb.storage.from("assets-quarantine").createSignedUploadUrl(path);
      if(error) return fail(500,"internal","无法创建上传地址",ch,correlation);
      await audit(auth.userId,"asset.sign_upload","asset",path,{},correlation);
      return ok({ path, token:data?.token, bucket:"assets-quarantine",
        note:"上传后需人工审核并确认图片不含二维码/证书编号/金额/会员编号/私人联系方式与 EXIF 元数据（当前环境不自动清理 EXIF）。" }, ch, correlation);
    }
    if(action==="publish"){
      if(!aal2) return fail(403,"need_mfa","发布素材需完成二次验证(MFA)",ch,correlation);
      const path=String(body.path??""); if(!path) return fail(400,"bad_path","缺少素材路径",ch,correlation);
      const dl = await sb.storage.from("assets-quarantine").download(path);
      if(dl.error||!dl.data) return fail(404,"not_found","隔离区素材不存在",ch,correlation);
      const up = await sb.storage.from("public-site-assets").upload(path, dl.data, { upsert:false });
      if(up.error) return fail(409,"publish_conflict","发布失败（可能已存在同名）",ch,correlation);
      await audit(auth.userId,"asset.publish","asset",path,{},correlation);
      return ok({ published:true, path }, ch, correlation);
    }
    if(action==="list_quarantine"){
      const { data } = await sb.storage.from("assets-quarantine").list(body.prefix??"",{ limit:100 });
      return ok({ items:data??[] }, ch, correlation);
    }
    if(action==="reject"){
      const path=String(body.path??""); const { error }=await sb.storage.from("assets-quarantine").remove([path]);
      if(error) return fail(500,"internal","操作失败",ch,correlation);
      await audit(auth.userId,"asset.reject","asset",path,{},correlation);
      return ok({ removed:true }, ch, correlation);
    }
    return fail(400,"bad_action","操作不合法",ch,correlation);
  }catch(_e){ return fail(500,"internal","服务异常",ch,correlation); }
});
