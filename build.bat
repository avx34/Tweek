@echo off
echo ========================================
echo Tweek桌面应用标准构建脚本
echo ========================================
echo.

REM 检查必要工具
where npm >nul 2>nul
if %errorlevel% neq 0 (
  echo 错误: 未找到npm，请先安装Node.js
  pause
  exit /b 1
)

where cargo >nul 2>nul
if %errorlevel% neq 0 (
  echo 错误: 未找到cargo，请先安装Rust
  pause
  exit /b 1
)

echo 1. 检查构建环境...
node --version
cargo --version
npm --version
echo.

echo 2. 安装前端依赖...
call npm ci
if %errorlevel% neq 0 (
  echo 错误: npm依赖安装失败
  pause
  exit /b 1
)
echo.

echo 3. 构建前端资源...
call npm run build
if %errorlevel% neq 0 (
  echo 错误: 前端构建失败
  pause
  exit /b 1
)
echo.

echo 4. 检查dist目录...
if not exist "dist\index.html" (
  echo 错误: dist目录缺少index.html
  pause
  exit /b 1
)
echo.

echo 5. 运行Tauri完整构建...
echo 注意: 首次构建可能需要较长时间下载Rust依赖
call npm run tauri build
if %errorlevel% neq 0 (
  echo 错误: Tauri构建失败
  echo.
  echo 可能的原因:
  echo 1. 缺少Windows构建工具 (Visual C++ Build Tools)
  echo 2. 缺少WiX Toolset (用于MSI打包)
  echo 3. 网络问题导致依赖下载失败
  pause
  exit /b 1
)
echo.

echo 6. 检查构建结果...
if exist "src-tauri\target\release\bundle\" (
  echo 构建成功! 输出文件位于:
  dir "src-tauri\target\release\bundle\"
) else if exist "src-tauri\target\release\desktop.exe" (
  echo 警告: 未生成bundle目录，但可执行文件已构建
  echo 可执行文件位置: src-tauri\target\release\desktop.exe
  echo.
  echo 注意: 这可能是因为Tauri配置中bundle.active=false
  echo 或缺少打包工具 (如WiX for Windows)
) else (
  echo 错误: 未找到构建输出
  pause
  exit /b 1
)
echo.

echo 7. 创建便携版 (可选)...
set /p create_portable="是否创建便携版? (y/N): "
if /i "%create_portable%"=="y" (
  echo 创建便携版...
  if not exist "..\..\Tweek_Portable" mkdir "..\..\Tweek_Portable"
  copy "src-tauri\target\release\desktop.exe" "..\..\Tweek_Portable\desktop.exe"
  xcopy "dist" "..\..\Tweek_Portable\dist" /E /I /Y
  echo 便携版创建完成: ..\..\Tweek_Portable\
)
echo.

echo ========================================
echo 构建流程完成!
echo ========================================
pause
