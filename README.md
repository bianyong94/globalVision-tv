# GlobalVision TV

TV 端前端项目（遥控器优先），复用现有 GlobalVision 后端 API。

## 功能

- 首页：banner + 分区瀑布流
- 搜索：分类筛选 + 关键词 + 季数视图
- 详情播放：多线路/多季切换 + 选集
- 历史记录：从历史直接回到对应线路/季
- AI 助手：调用 `/api/ai/ask` 并给出可跳转检索
- 账户：登录/注册/退出

## 运行

```bash
npm install
npm run dev
```

默认端口：`5177`

## 环境变量

- `VITE_API_BASE_URL`
  - 本地开发示例：`http://localhost:3000/api`
  - 线上同域反代：`/api`

## TV 操作

- `↑ ↓ ← →`：焦点移动
- `Enter`：确认
- `Backspace / Esc`：返回上一级

## APK（Android TV）打包建议

1. 先将本项目部署为 HTTPS 站点。
2. 使用 Capacitor 创建 Android 容器并指向该站点。
3. 在 Android TV 模拟器/真机验证：焦点、播放、返回键、网络超时。

说明：网页能力下投屏、后台播放、DRM 等受系统 WebView 能力限制，生产建议后续升级为原生播放器容器。

### Capacitor 命令示例

```bash
npm i -D @capacitor/cli
npm i @capacitor/core @capacitor/android
npx cap init
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
