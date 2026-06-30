// 健康检查：仅返回服务状态与版本，不含敏感信息。
import { ok, cid } from "../_shared/http.ts";
Deno.serve(() => ok({ service: "mikido-backend", status: "up", version: "v2.0.0", time: new Date().toISOString() }, {}, cid()));
