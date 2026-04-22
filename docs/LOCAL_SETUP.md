# 本地运行与部署指南

本文档旨在介绍如何在本地机器上配置合适的环境，以跑通本可视化系统，并进行后续改造。

## 环境要求

在开始之前，请确保您的开发机器上已安装以下环境：

- **Node.js**: 推荐版本 18.x 或 20.x 及以上 (LTS 版本)。
- **npm**: (随 Node.js 安装) 或 **yarn** / **pnpm**。
- 一款现代化的代码编辑器（推荐配套使用 VSCode 以及 TypeScript 插件）。

## 安装 Node.js（Windows 自定义目录安装）

### 方法一：使用 MSI 安装程序

1. 从 [Node.js 官网](https://nodejs.org/zh-cn/download/) 下载 LTS 版本的 Windows 安装包 (.msi)
2. 运行安装程序，选择自定义安装路径
3. 建议安装到非系统盘（如 `D:\nodejs` 或 `E:\nodejs`）

### 方法二：使用便携版（推荐）

1. 从 [Node.js 官网](https://nodejs.org/zh-cn/download/) 下载 Windows 二进制压缩包 (.zip)
2. 解压到目标目录（如 `E:\nodejs\node-v24.15.0-win-x64`）
3. 将 `E:\nodejs\node-v24.15.0-win-x64` 添加到系统 PATH 环境变量

### 验证安装

```powershell
# 在 PowerShell 中设置临时 PATH（当前会话有效）
$env:Path = $env:Path + ";E:\nodejs\node-v24.15.0-win-x64"

# 验证 Node.js 和 npm
node --version
npm --version
```

### 永久设置 PATH（需要管理员权限）

```powershell
# 用户级 PATH（推荐，无需管理员权限）
[Environment]::SetEnvironmentVariable("Path", [Environment]::GetEnvironmentVariable("Path", "User") + ";E:\nodejs\node-v24.15.0-win-x64", "User")

# 或系统级 PATH（需要管理员权限）
[Environment]::SetEnvironmentVariable("Path", [Environment]::GetEnvironmentVariable("Path", "Machine") + ";E:\nodejs\node-v24.15.0-win-x64", "Machine")
```

## 获取代码并安装依赖

您可以将当前项目导出或者通过 Git 克隆到本地工作目录：

```bash
# 1. 进入项目目录
cd /path/to/your/project

# 2. 安装项目依赖
npm install
```

如果不希望由于包版本升级产生意外的 Break Change，建议使用：
```bash
npm ci
```

## 本地启动可视化系统

### 方法一：直接运行（开发时）

```bash
npm run dev
```

执行完毕后，控制台中将会输出一段本地局域网访问地址（默认为 `http://localhost:5173` 或者 `http://127.0.0.1:3000` 视具体配置而定）。在浏览器中访问该链接即可查看物理仿真场景。

因为 Vite 支持热重载 (HMR)，在修改 `React` 组件或 `TypeScript` 文件时，浏览器中的 Canvas 会自动刷新以应用更改。

### 方法二：后台运行（长期运行）

在 Windows 上，如果希望开发服务器在后台持续运行而不受终端关闭影响，可以使用 `Start-Process`：

```powershell
# 设置 Node.js 路径
$nodePath = "E:\nodejs\node-v24.15.0-win-x64\node.exe"
$projectPath = "E:\2_D_engine"

# 后台启动 Vite 开发服务器
Start-Process -FilePath $nodePath -ArgumentList "$projectPath\node_modules\vite\bin\vite.js","--host","127.0.0.1","--port","3000" -WorkingDirectory $projectPath -WindowStyle Hidden
```

### 查看服务器状态

```powershell
# 方法一：检查端口是否在监听（推荐）
netstat -ano | Select-String ":3000"

# 看到 "LISTENING" 说明服务器正在运行
# TCP    127.0.0.1:3000         0.0.0.0:0              LISTENING       41724
```

### 关闭服务器

```powershell
# 方法一：根据端口查找 PID 后关闭（精确）
# 1. 查找占用 3000 端口的进程 PID
netstat -ano | Select-String ":3000" | Select-String "LISTENING"

# 2. 使用 PID 关闭进程（假设 PID 是 41724）
Stop-Process -Id 41724 -Force

# 方法二：关闭所有 node 进程（简单但可能误伤）
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force

# 方法三：通过进程名称关闭 Vite
Get-Process | Where-Object { $_.ProcessName -like "*node*" -or $_.ProcessName -like "*vite*" } | Stop-Process -Force
```

### 完整流程示例

```powershell
# ===== 启动服务器 =====
# 1. 启动后台服务器
$nodePath = "E:\nodejs\node-v24.15.0-win-x64\node.exe"
$projectPath = "E:\2_D_engine"
Start-Process -FilePath $nodePath -ArgumentList "$projectPath\node_modules\vite\bin\vite.js","--host","127.0.0.1","--port","3000" -WorkingDirectory $projectPath -WindowStyle Hidden

# 2. 确认服务器启动成功
Start-Sleep -Seconds 2
netstat -ano | Select-String ":3000" | Select-String "LISTENING"

# ===== 使用开发服务器 =====
# 在浏览器访问 http://127.0.0.1:3000

# ===== 关闭服务器 =====
# 查找并关闭进程
$pid = (netstat -ano | Select-String ":3000" | Select-String "LISTENING" | ForEach-Object { ($_ -split "\s+")[-1] })
if ($pid) { Stop-Process -Id $pid -Force }
```

## 其他脚本命令

- `npm run build`: 生产环境构建。将代码经过 ESBuild 处理和混淆，输出至 `dist` 目录。
- `npm run preview`: 在本地预览已构建 (`npm run build`) 完成的生产包。
- `npm run test` (如果有): 运行 `vitest` 测试用例（可以在物理引擎内核重构后使用此命令跑通单元测试验证稳定性）。

## Windows 代理设置问题排查

如果遇到 `localhost 拒绝连接` 或 `127.0.0.1 拒绝连接` 的问题，可能是系统代理设置导致的。

### 检查代理设置

```powershell
Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" | Select-Object ProxyEnable, ProxyServer, ProxyOverride
```

### 解决方案

1. **临时关闭代理**：Edge 浏览器设置 → 代理 → 手动关闭

2. **添加本地例外**：在代理设置的 "不使用代理服务器" 列表中添加：
   - `localhost`
   - `127.0.0.1`
   - `*.localhost`

3. **通过注册表添加例外**：

   ```powershell
   # 将 *localhost* 添加到 ProxyOverride
   $currentOverride = (Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings").ProxyOverride
   $newOverride = "*localhost*;" + $currentOverride
   Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" -Name ProxyOverride -Value $newOverride

   # 刷新设置
   $signature = @'
   [DllImport("wininet.dll", SetLastError = true, CharSet=CharSet.Auto)]
   public static extern bool InternetSetOption(IntPtr hInternet, int dwOption, IntPtr lpBuffer, int dwBufferLength);
'@
   $type = Add-Type -MemberDefinition $signature -Name WinINet -Namespace PInvoke -PassThru
   $type::InternetSetOption(0, 39, [IntPtr]::Zero, 0) | Out-Null
   ```

4. **或者直接修改注册表**：
   - 打开注册表编辑器 (`regedit`)
   - 定位到 `HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Internet Settings`
   - 修改 `ProxyOverride` 值，添加 `*localhost*;` 开头

### 验证修复

修改后重启浏览器或清除缓存，然后访问 `http://127.0.0.1:3000`

## 关于在开发环境中的常见调整

由于系统基于 Vite 和 TailwindCSS，配置都在标准文件内：
- 端口修改：如果想要修改端口，可以在根目录下找到（或新建）`vite.config.ts`，在 `server.port` 中修改。
- 全局样式：TailwindCSS 的全局入口位于 `src/index.css`，如有定制样式主题需要可以在此处进行覆写。

## 快速命令参考

| 操作 | 命令 |
|------|------|
| 启动服务器 | `npm run dev` |
| 后台启动 | `Start-Process ...` (见上文) |
| 检查运行状态 | `netstat -ano \| Select-String ":3000"` |
| 关闭服务器 | `Get-Process node \| Stop-Process -Force` |
