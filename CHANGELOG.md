<!--
维护规则：遵循 Keep a Changelog 1.1.0 与 Semantic Versioning 2.0.0。
[未发布] 在最上面；已发布版本按新到旧排列，必须带日期（YYYY-MM-DD）。
只记录用户可见改动，分组为 Added / Changed / Deprecated / Removed / Fixed / Security，只显示非空分组。
版本号不带 v，git tag 带 v；compare 链接里的版本号与实际 tag 名逐字一致。
-->

# Changelog

本仓库的所有用户可见改动记录于此。格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [未发布]

### Added

- 采用 MIT 协议开源：新增 `LICENSE`，并在 `package.json` 声明 `"license": "MIT"`。

## [0.1.0] - 2026-12-13

### Added

- 侧边栏「聊天 / 工作」模式胶囊：点左半直接进入聊天输入框，点右半走 DSH 原生工作模式。
- `Ctrl+Shift+D`（macOS `⌘⇧D`）在两种模式间切换，并回到该模式上次所在的会话；可在「设置 → 快捷键」改绑。
- 聊天模式使用 DSH 自带的 `chat` 预设，插件不声明、不覆盖预设；聊天会话锁定在该预设上，工作模式沿用 profile 默认预设。
- 专属聊天工作区（默认 `~/.dsh/chat-ui`，标题「聊天」）与独立的会话列表：置顶、归档、三档视图筛选、相对时间、悬停行操作与分页。
- 工作模式不显示聊天工作区及其会话，其余界面保持原生。
- 两种模式共用的轮次耗时行：回答页脚「用量 / 时刻」右侧显示「用时」。
- 插件页「聊天与工作模式」底部的胶囊亮度滑块，调整选中半边的不透明度（20%–100%，默认 70%）。

[未发布]: <https://github.com/llql1211/DSH-ChatUI/compare/v0.1.0...HEAD>
[0.1.0]: <https://github.com/llql1211/DSH-ChatUI/releases/tag/v0.1.0>
