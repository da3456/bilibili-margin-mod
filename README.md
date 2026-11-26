<div align="center">

<h1>bilibili-margin-mod</h1>

<p><strong>基于改造外观的 B 站界面扩展 mod。</strong></p>
<p>在保留原有功能与原生播放体验的基础上，重新调整了界面外观。</p>

<p>
  <img src="https://img.shields.io/badge/browser-Edge%20%2F%20Chrome%20%2F%20Firefox-535b66" alt="支持 Edge、Chrome 和 Firefox" />
  <img src="https://img.shields.io/badge/extension-Manifest%20V3-535b66" alt="Manifest V3" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-535b66" alt="MIT 许可" /></a>
</p>

<p>
  <a href="#快速开始">快速开始</a> ·
  <a href="#功能">功能</a> ·
  <a href="#常见问题">常见问题</a> ·
  <a href="CHANGELOG.md">更新日志</a>
</p>

<p><strong>简体中文</strong> | <a href="README.en.md">English</a></p>

</div>

## 说明

本项目是一个 B 站界面扩展的 mod：功能沿用上游代码，界面外观经过重新调整。仓库从当前这份代码开始独立维护，不包含上游的提交历史。

上游项目以 MIT 许可发布，原始版权声明保留在 [LICENSE](LICENSE)。第三方组件与字体的许可分别见[设计参考与致谢](docs/design-references.md)和[字体许可说明](public/fonts/FONTS-LICENSES.md)。

## 快速开始

自行构建并加载（需要 Node.js 22）：

```bash
npm ci
npm run build
```

1. 打开 `edge://extensions` 或 `chrome://extensions`，开启**开发者模式**。
2. 点击**加载已解压的扩展程序**，选择 `dist/` 文件夹。
3. 打开或刷新 [B 站](https://www.bilibili.com/)。

更新时重新执行上面的构建，在扩展管理页点击**重新加载**，再刷新 B 站。变化见[更新日志](CHANGELOG.md)。

在提供 `zip` 命令的环境中运行 `npm run pack` 会生成 `margin.zip`；运行 `npm run pack:firefox` 会生成 `margin-firefox.zip`，打开 `about:debugging#/runtime/this-firefox`，点击**临时载入附加组件**并选择该 zip 即可在 Firefox 140 及以上临时载入（重启 Firefox 后会被移除）。

其他 Chromium 内核浏览器（Brave、Opera、Vivaldi、Arc 等）可以按 Chrome 的步骤安装，但未逐一测试。Safari 暂不支持。

## 功能

| 模块 | 可以做什么 |
| --- | --- |
| 首页与搜索 | 个性推荐、热门视频、无限加载、换一批，以及关键词、UP 主、播放量和时长过滤。 |
| 原生播放 | 重新排版标题、UP 主卡片、选集与推荐列表，保留原生播放器、弹幕、评论、清晰度及全屏操作。 |
| 收藏与稍后再看 | 玻璃文件夹收藏抽屉、稍后再看列表、观看进度和视频右键菜单。 |
| 足迹 | 年 / 月热力图、每日首次打开时间与停留时长、观看历史补全、数据来源提示。 |
| 阅读与账号页面 | 动态、图文、专栏的阅读布局，以及个人空间、历史、动态流和消息页面的统一界面。 |
| 外观与背景 | 亮色、暗色、跟随系统；13 款动态背景、自定义图片与强度调节，包含汇流和点击冲击波。 |
| 快捷操作 | 搜索联想、命令面板、悬停预览、可翻面的头像工牌和可修改城市的天气卡片。 |
| 本地数据 | 设置与足迹保存在本机，可导出和导入 JSON 备份。 |

部分账号功能需要登录 B 站；是否可用也受 B 站自身的接口、权限与地区限制影响。

## 常见问题

### 怎么临时回到 B 站原版？

在顶栏菜单选择**原版**，或在页面链接中添加 `?margin=off`。也可以在扩展弹窗中关闭扩展。

### 会替换播放器或影响我的账号吗？

播放仍由 B 站原生播放器负责。扩展使用你当前的 B 站登录状态请求页面所需的数据；收藏、稍后再看等操作仍通过 B 站接口完成。

### 会自动更新吗？

不会。自行构建、解压加载的版本需要按上面的步骤重新构建并点击**重新加载**。

### 动态背景是否一直运行？

页面可见时，背景在滚动和视频播放期间保持动态；标签页隐藏时暂停，并遵循系统的“减少动态效果”设置。开场动画覆盖页面时会暂缓底层背景绘制。渲染采用自适应调度，实际帧率取决于设备和页面负载，不保证所有场景固定 60fps。参见[性能说明](docs/performance-v0.31.0.md)。

## 隐私

本扩展不运营统计或数据收集服务器。设置、足迹与自定义背景保存在本机；导出备份由你自行保存。

天气功能会请求 `ipwho.is` 获取粗略城市定位，并向 Open-Meteo 请求城市搜索和天气预报；这些服务会收到必要的 IP、城市或坐标信息。B 站账号、收藏与观看历史不会发送给天气服务。完整说明见[隐私政策](PRIVACY.md)。

本扩展为独立的个人改造版本，**非 bilibili 官方产品，与哔哩哔哩无关联**。

## 开发

页面使用原生 TypeScript、CSS 和 Shadow DOM；Vite 按路由拆分页面模块，后台 service worker 负责合并足迹计时，中文字体按字符范围分包。构建结果在 `dist/`，可直接作为解压扩展加载。设计来源与第三方署名见[设计参考与致谢](docs/design-references.md)。

## 许可

[MIT License](LICENSE)。本仓库基于上游 MIT 项目改造，原始版权声明保留在 LICENSE 中；第三方组件、字体与素材的许可分别见[设计参考与致谢](docs/design-references.md)和[字体许可说明](public/fonts/FONTS-LICENSES.md)。