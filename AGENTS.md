# AGENTS.md

本文件适用于整个仓库；用户当前明确指令优先于本文件。

## 仓库功能

DSH web 插件，把「新会话」拆成两种模式：

- 聊天：侧边栏胶囊左半或 `Ctrl+Shift+D` 进入，使用 DSH **自带的 `chat` 预设**（对话人格 + 联网检索/抓取 + 日期提醒 + 上下文压缩；无 Shell、文件读写、计划、待办与子代理）。会话固定在 `<DSH_HOME>/chat-ui` 工作区（默认 `~/.dsh/chat-ui`，标题「聊天」），侧边栏用独立的聊天会话列表（置顶、归档、三档视图筛选、相对时间、悬停行操作）替代原生工作区浏览器。
- 工作：沿用 DSH 原生行为。

两种模式共用的新增只有回答页脚的「用时」行和模式切换快捷键（「设置 → 快捷键」可改绑）。插件不含预设 patch，不 fork DSH 本体，靠公开槽位注册与少量原型补丁实现。

## 文件分布

| 路径 | 作用 |
| --- | --- |
| `package.json` | 包名 `@local/dsh-chat-ui`、`exports`、`dsh.bundle.patch` / `dsh.client` 声明 |
| `cordis.patch.yml` | bundle patch：一行 `insert`，把本包装进 profile；没有预设层 |
| `index.js` | Host 半：建并注册聊天工作区、按工作区目录把聊天会话锁在 `chat` 预设上 |
| `client.js` | Client 半：界面、模式状态、新会话路由、项目锁定、工作模式过滤、聊天会话列表、耗时行、插件页亮度设置；顶部是中英文案与常量 |
| `locale/` | 插件显示元数据（中英文标题与描述） |
| `icon.svg` | 插件图标 |
| `README.md` | 面向使用者：功能、安装、使用、原理简述、已知限制与卸载 |
| `docs/IMPLEMENTATION.md` | 面向维护者：槽位与补丁、配置项、内部标识、手动验证清单 |
| `CHANGELOG.md` | 用户可见改动，发布正文由它生成（仓库根目录） |
| `.github/workflows/release.yml` | 推 `v*` tag 时从 changelog 取正文并创建 GitHub Release |

## 开发要点

- 无构建步骤：`client.js` 改完刷新页面即可，不生效就重启 `dsh web`。
- 改名要同步四处：`package.json`、`cordis.patch.yml` 的 `name` 与 `id`、`client.js` 里 `load({ id })`，以及 profile 的 `bundles`。
- 内部标识集中在 `client.js` 顶部：`CHAT_PRESET`（`chat`）、`CHAT_DIRECTORY`（`chat-ui`）、`LOCALE_NS`（`chatUI`）、`MODE_KEY` / `LAST_SESSION_KEY` / `ARCHIVED_FILTER_KEY` / `CAPSULE_OPACITY_KEY`（`dsh.chat-ui.*`）、`MODE_ATTRIBUTE`（`data-dcu-mode`）、`dcu-` CSS 前缀。改一处要全量替换。
- 版本号遵循 SemVer 2.0.0，不带 `v`；tag 带 `v`。默认不自动 commit/tag/push，改动先自检再说明。
