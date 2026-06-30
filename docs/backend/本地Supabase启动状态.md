# 本地 Supabase 启动状态

生成时间：2026-06-29T13:43:56

## CLI
- 安装方式：项目内 npm devDependency，不使用全局 Supabase CLI。
- 版本：2.108.0

## supabase status
`	ext
node.exe : Using workdir backend/supabase
At line:1 char:1
+ & "（本机路径已隐藏）" "（本机路径已隐藏）"  ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (Using workdir backend/supabase:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
failed to inspect container health: error during connect: in the default daemon configuration on Windows, the docker cl
ient must be run with elevated privileges to connect: Get "http://%2F%2F.%2Fpipe%2Fdocker_engine/v1.51/containers/supab
ase_db_supabase/json": open //./pipe/docker_engine: The system cannot find the file specified.
Try rerunning the command with --debug to troubleshoot the error.
`

## migration 状态
`	ext
node.exe : Using workdir backend/supabase
At line:1 char:1
+ & "（本机路径已隐藏）" "（本机路径已隐藏）"  ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (Using workdir backend/supabase:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
Cannot find project ref. Have you run supabase link?
Try rerunning the command with --debug to troubleshoot the error.
`

## healthcheck
`	ext
无法连接到远程服务器
`

## 结论
Docker daemon 不可用，真实 Supabase Local 未启动；migrations、Edge Functions、Auth、TOTP、RLS 未能真实验证。
