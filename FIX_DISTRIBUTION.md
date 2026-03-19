# Tweek桌面应用打包问题修复指南

## 问题分析

用户反馈："打包后运行可执行文件显示localhost拒绝连接"

### 根本原因

1. **路径问题**：Tauri应用运行时，`frontendDist`配置的`"../dist"`路径相对于可执行文件位置不正确
2. **资源加载**：应用尝试从`http://localhost:1420`加载资源，而不是从本地文件系统
3. **构建配置**：Tauri的`devUrl`和`frontendDist`配置在开发和生产环境中有差异

## 解决方案

### 方案一：修正Tauri配置并重新构建

1. **更新`tauri.conf.json`配置**：
```json
{
  "build": {
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../../dist"  // 相对于src-tauri目录的正确路径
  }
}
```

2. **重新构建**：
```bash
cd apps/desktop
npm run build
cd src-tauri
cargo build --release
```

### 方案二：创建便携式版本（推荐）

1. **创建正确的目录结构**：
```
Tweek_Portable/
├── desktop.exe          # 主可执行文件
├── dist/                # 前端资源文件
│   ├── index.html
│   ├── assets/
│   └── ...
└── README.txt
```

2. **使用自动化脚本创建便携版**：

创建 `create_portable.bat`：
```batch
@echo off
echo 创建Tweek便携版...
set SOURCE_DIR=apps/desktop
set TAURI_DIR=%SOURCE_DIR%\src-tauri
set OUTPUT_DIR=Tweek_Portable

REM 清理旧版本
if exist %OUTPUT_DIR% rmdir /s /q %OUTPUT_DIR%
mkdir %OUTPUT_DIR%

REM 构建前端
cd %SOURCE_DIR%
call npm run build

REM 构建Tauri应用
cd %TAURI_DIR%
call cargo build --release

REM 复制可执行文件
copy target\release\desktop.exe ..\..\%OUTPUT_DIR%\desktop.exe

REM 复制前端资源
xcopy ..\dist ..\..\%OUTPUT_DIR%\dist /E /I /Y

REM 复制必要的DLL文件（如果有）
if exist target\release\*.dll copy target\release\*.dll ..\..\%OUTPUT_DIR%\

echo 创建完成！便携版位于 %OUTPUT_DIR% 目录
pause
```

### 方案三：修复现有构建

如果已经构建了`desktop.exe`，可以手动修复：

1. **复制dist目录到正确位置**：
```batch
cd apps/desktop
mkdir -p src-tauri\target\release\dist
xcopy dist src-tauri\target\release\dist /E /I /Y
```

2. **测试运行**：
```batch
cd apps\desktop\src-tauri\target\release
desktop.exe
```

## 详细步骤

### 步骤1：验证当前构建状态

```batch
cd apps/desktop/src-tauri/target/release
dir desktop.exe
dir dist
```

### 步骤2：修正配置和重新构建

1. **修正`tauri.conf.json`**：
```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Tweek",
  "version": "0.1.0",
  "identifier": "com.tweek.app",
  "build": {
    "beforeDevCommand": "npm run dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../../dist"  // 修正为相对于src-tauri目录
  },
  "app": {
    "withGlobalTauri": true,
    "windows": [
      {
        "title": "Tweek - Planning System",
        "width": 1200,
        "height": 800,
        "minWidth": 800,
        "minHeight": 600,
        "center": true,
        "devtools": true
      }
    ],
    "security": {
      "csp": null
    }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.icns",
      "icons/icon.ico"
    ]
  }
}
```

2. **重新构建**：
```batch
cd apps/desktop
npm run build
cd src-tauri
cargo clean
cargo build --release
```

### 步骤3：测试构建结果

1. **检查文件结构**：
```batch
cd apps/desktop/src-tauri/target/release
tree /f
```

预期结构：
```
target/release/
├── desktop.exe
├── dist/
│   ├── index.html
│   └── assets/
│       ├── index-*.js
│       └── index-*.css
└── (其他必要文件)
```

2. **测试运行**：
```batch
cd apps/desktop/src-tauri/target/release
start desktop.exe
```

## 常见问题排查

### 问题1：仍然显示"localhost拒绝连接"

**原因**：前端资源路径配置错误或资源未正确加载

**解决**：
1. 检查`dist`目录是否存在于可执行文件同一目录
2. 检查`index.html`中的资源路径是否使用相对路径
3. 在`tauri.conf.json`中禁用开发服务器配置：

```json
{
  "build": {
    "devUrl": "http://localhost:1420",
    "frontendDist": "../../dist"
  },
  "app": {
    "withGlobalTauri": true
  }
}
```

### 问题2：白屏或无响应

**原因**：前端资源加载失败或JavaScript错误

**解决**：
1. 检查控制台错误（按F12）
2. 确保所有必要的文件都存在
3. 检查网络请求是否被阻止

### 问题3：缺少DLL文件

**原因**：Windows运行时库缺失

**解决**：
1. 安装 [Visual C++ Redistributable](https://aka.ms/vs/17/release/vc_redist.x64.exe)
2. 安装 [WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)

## 优化建议

### 1. 使用Tauri完整构建

```bash
cd apps/desktop
npm run tauri build
```

这会生成包含所有依赖的完整安装包，位于`src-tauri/target/release/bundle/`

### 2. 创建安装程序

```bash
cd apps/desktop
npm run tauri build -- --bundles msi
```

生成MSI安装程序，自动处理文件部署和路径配置。

### 3. 添加环境变量检查

在应用启动时检查资源路径：
```javascript
// 在main.tsx或App.tsx中添加
if (import.meta.env.PROD) {
  console.log('生产环境，使用本地文件');
}
```

## 最终验证

成功修复后，应用应该：
1. ✅ 双击`desktop.exe`直接启动
2. ✅ 不显示任何网络连接错误
3. ✅ 正常加载界面和功能
4. ✅ 可以正常登录和使用所有功能

## 紧急修复（如果上述方案无效）

如果时间紧迫，可以使用最简单的便携版方案：

```batch
@echo off
REM 1. 创建便携目录
mkdir Tweek_Fixed

REM 2. 复制可执行文件
copy apps\desktop\src-tauri\target\release\desktop.exe Tweek_Fixed\

REM 3. 复制前端资源
xcopy apps\desktop\dist Tweek_Fixed\dist /E /I /Y

REM 4. 创建启动脚本
echo @echo off > Tweek_Fixed\启动.bat
echo start desktop.exe >> Tweek_Fixed\启动.bat

echo 修复完成！请运行 Tweek_Fixed\启动.bat
pause
```

## 技术支持

如果问题仍然存在，请提供：
1. 错误信息的完整截图
2. 控制台输出（按F12）
3. 系统环境信息

---
*最后更新：2026年3月9日*
*适用于解决Tweek桌面应用打包问题*
