# Tweek桌面应用分发指南

## 构建可执行文件

### 方法一：使用Tauri CLI（完整构建）

1. **安装必要工具**：
   ```bash
   # 确保已安装Rust
   rustc --version

   # 确保已安装Node.js和npm
   node --version
   npm --version

   # 安装Tauri CLI（如果未安装）
   npm install @tauri-apps/cli
   ```

2. **构建应用**：
   ```bash
   # 进入桌面应用目录
   cd apps/desktop

   # 安装前端依赖
   npm install

   # 构建前端代码
   npm run build

   # 构建Tauri应用（生成安装包）
   npm run tauri build
   ```

3. **输出位置**：
   - Windows: `src-tauri/target/release/bundle/msi/` 目录下的 `.msi` 安装程序
   - macOS: `src-tauri/target/release/bundle/dmg/` 目录下的 `.dmg` 文件
   - Linux: `src-tauri/target/release/bundle/` 目录下的 `.deb` 或 `.AppImage` 文件

### 方法二：仅构建可执行文件（无安装包）

```bash
cd apps/desktop
# 构建前端
npm run build

# 仅编译Rust代码，生成可执行文件
cd src-tauri
cargo build --release
```

可执行文件位置：`src-tauri/target/release/desktop.exe`（Windows）

## 快速分发方案

### 方案A：便携式版本（推荐）
1. **创建便携式包**：
   ```
   Tweek_Portable/
   ├── desktop.exe          # 主可执行文件
   ├── resources/           # 前端资源文件
   ├── config.json          # 配置文件
   └── README.txt           # 使用说明
   ```

2. **压缩分发**：
   - 将整个 `src-tauri/target/release` 目录打包为ZIP文件
   - 用户解压后可直接运行 `desktop.exe`

### 方案B：NSIS安装程序
1. **使用Tauri内置的NSIS**：
   ```bash
   cd apps/desktop
   npm run tauri build -- --bundles nsis
   ```

2. **生成的安装程序**：
   - `src-tauri/target/release/bundle/nsis/` 目录下的 `.exe` 安装程序

### 方案C：MSI安装程序（企业部署）
```bash
cd apps/desktop
npm run tauri build -- --bundles msi
```

## Windows环境下的具体步骤

### 1. 完整构建过程
```powershell
# 步骤1：安装构建工具
choco install rust-msvc nodejs

# 步骤2：构建应用
cd apps/desktop
npm install
npm run build
npm run tauri build

# 步骤3：找到构建产物
dir src-tauri\target\release\bundle\
```

### 2. 创建绿色版（无需安装）
```powershell
# 复制必要文件
mkdir Tweek_Green
copy src-tauri\target\release\desktop.exe Tweek_Green\
xcopy dist Tweek_Green\dist /E /I
copy src-tauri\target\release\*.dll Tweek_Green\

# 创建启动脚本
echo @echo off > Tweek_Green\run.bat
echo start desktop.exe >> Tweek_Green\run.bat

# 打包
powershell Compress-Archive -Path Tweek_Green -DestinationPath Tweek_Green.zip
```

## 分发文件说明

### 必需文件
1. **主可执行文件**：`desktop.exe`（或对应平台的可执行文件）
2. **前端资源**：`dist/` 目录中的所有文件
3. **运行时库**：必要的DLL文件（Windows）

### 可选文件
1. **配置文件**：`tauri.conf.json` 的修改版本
2. **图标文件**：应用图标
3. **许可证文件**：软件使用条款
4. **使用手册**：用户指南

## 用户安装说明

### 对于便携版
1. 下载 `Tweek_Portable.zip`
2. 解压到任意目录
3. 双击 `desktop.exe` 运行

### 对于安装程序版
1. 下载 `Tweek_Setup.exe` 或 `Tweek_Setup.msi`
2. 运行安装程序
3. 按照向导完成安装
4. 从开始菜单或桌面快捷方式启动

## 高级配置

### 自定义应用信息
修改 `src-tauri/tauri.conf.json`：
```json
{
  "productName": "Tweek桌面版",
  "version": "1.0.0",
  "identifier": "com.tweek.desktop",
  "app": {
    "windows": [{
      "title": "Tweek - 个人计划系统",
      "width": 1200,
      "height": 800
    }]
  }
}
```

### 代码签名（Windows）
```bash
# 需要代码签名证书
npm run tauri build -- --no-sign false
```

## 故障排除

### 常见问题1：构建失败
```bash
# 清理缓存重新构建
cd apps/desktop
rm -rf node_modules
rm -rf src-tauri/target
npm install
npm run build
```

### 常见问题2：运行时缺少DLL
- 安装 [Visual C++ Redistributable](https://aka.ms/vs/17/release/vc_redist.x64.exe)
- 安装 [WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)

### 常见问题3：前端资源加载失败
确保 `dist` 目录与可执行文件在同一目录结构：
```
desktop.exe
└── dist/
    ├── index.html
    ├── assets/
    └── ...
```

## 更新和维护

### 创建新版本
1. 更新 `package.json` 中的版本号
2. 更新 `tauri.conf.json` 中的版本号
3. 重新构建并分发

### 自动更新（Tauri Updater）
1. 配置更新服务器
2. 启用自动更新功能
3. 发布新版本时自动推送更新

## 安全建议

1. **代码签名**：使用有效证书对应用进行签名
2. **防病毒白名单**：将应用提交到防病毒软件厂商
3. **权限控制**：仅请求必要的系统权限
4. **数据加密**：对本地存储的敏感数据加密

## 联系和支持

- 问题反馈：GitHub Issues
- 功能建议：GitHub Discussions
- 紧急支持：项目维护者邮箱

---

*最后更新：2026年3月9日*
*适用于 Tweek v0.1.0*
