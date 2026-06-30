// 公开内容：仅返回已发布 articles 与公开 events；不返回草稿/内部字段。
import { corsHeaders } from "../_shared/cors.ts";
import { ok, fail, cid } from "../_shared/http.ts";
import { serviceClient } from "../_shared/roles.ts";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
Deno.serve(async (req) => {
  const ch = corsHeaders(req.headers.get("Origin"));
  const correlation = cid();
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: ch });
  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "articles";
  const slug = url.searchParams.get("slug");
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "12", 10) || 12, 50);
  const sb = serviceClient();
  try {
    if (type === "articles") {
      if (slug) {
        if (!SLUG_RE.test(slug)) return fail(400, "bad_slug", "无效内容", ch, correlation);
        const { data } = await sb.from("articles")
          .select("slug,title,category,excerpt,cover_asset_id,body_format,body_text,published_at,seo_title,seo_description")
          .eq("slug", slug).eq("status", "published").maybeSingle();
        if (!data) return fail(404, "not_found", "内容不存在", ch, correlation);
        return ok(data, ch, correlation);
      }
      const { data } = await sb.from("articles")
        .select("slug,title,category,excerpt,cover_asset_id,published_at,is_pinned")
        .eq("status", "published").order("is_pinned",{ascending:false}).order("published_at",{ascending:false}).limit(limit);
      return ok({ items: data ?? [] }, ch, correlation);
    }
    if (type === "events") {
      const { data } = await sb.from("events")
        .select("slug,title,event_type,excerpt,cover_asset_id,city,start_at,end_at,signup_url,is_pinned")
        .eq("status","published").eq("is_public",true).order("start_at",{ascending:true}).limit(limit);
      return ok({ items: data ?? [] }, ch, correlation);
    }
    return fail(400, "bad_type", "参数错误", ch, correlation);
  } catch (_e) { return fail(500, "internal", "服务暂不可用", ch, correlation); }
});
