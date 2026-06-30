# Cloudflare / Netlify 安全 Header 示例

## Netlify `_headers`
```
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=()
  X-Frame-Options: SAMEORIGIN
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' https://*.supabase.co; frame-ancestors 'self'
/admin/*
  Cache-Control: no-store
  X-Frame-Options: DENY
  Content-Security-Policy: default-src 'self'; img-src 'self' data: https:; style-src 'self'; script-src 'self'; connect-src 'self' https://*.supabase.co; frame-ancestors 'none'
```

## Cloudflare
- 用 Transform Rules / Response Header Modification 配置同名 Header。
- HSTS 在 SSL/TLS → Edge Certificates 启用。
- 后台路径用 Configuration Rule 设置 Cache-Control: no-store。
