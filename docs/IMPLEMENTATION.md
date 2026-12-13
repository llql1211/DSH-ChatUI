# 实现说明

面向维护者：记录 DSH Chat UI 的实现结构、依赖的 DSH 内部接口，以及升级时的风险点。使用者请看 [README.md](../README.md)。

## 两半分工

插件分两半，没有构建步骤：`client.js` 改完刷新页面即可，不生效就重启 `dsh web`。

- Host 半 [index.js](../index.js)：建并注册聊天工作区，按工作区目录把聊天会话锁在 `chat` 预设上。
- Client 半 [client.js](../client.js)：贡献全部界面，`dsh.client.platform: web`，中英文案与常量集中在文件顶部。

bundle patch 只有 [cordis.patch.yml](../cordis.patch.yml) 一行，把本包装进 profile；不往用户预设目录写任何东西，也不 fork DSH 本体。

## Host 半 —— index.js

1. 在 `<DSH_HOME>/chat-ui`（默认 `~/.dsh/chat-ui`）建目录，注册成标题为「聊天」的工作区；已注册的路径不动。
2. 在 `agentPresets.select` 的原型上补一层：会话 `cwd` 是聊天目录、而目标预设不是 `chat` 时拒绝。`chat` 本身是正常的可选预设，工作会话用它不受影响；锁只按聊天工作区的目录判定。

两条都是尽力而为：工作区失败只打一条 warn，客户端会退回目录选择框；拿不到 `agentPresets` 时不锁。

## Client 半 —— client.js

| 席位 | 作用 |
| --- | --- |
| `sidebar.panellist` ×2 | 「聊天」「工作」两行，CSS 并成一个横向胶囊；点击与焦点圈仍归侧边栏 |
| `main` ×2 | 每行配一个瞬时面板，执行一次动作后立刻把中间栏交还会话 |
| `sidebar.workspaces` | `priority: -1`，仅聊天模式注册，接管工作区区域；注销即让原生浏览器回来 |
| `shell.overlay` ×5 | 隐藏原生「新会话」按钮与空会话占位行、切换模式相关 DOM、失败提示卡、行操作 Toast、「停止并归档」确认框 |
| `conversation.session.header.actions` | 不画东西；按 DSH 的折叠公式决定视图标签行那个「更多」启动器该不该显示 |
| `conversation.chat.turnTail` | 耗时行的载体：把四个数写在一个隐藏节点上，并留一条兜底行 |
| `conversation.chat.assistant-actions` | 同一行耗时的画笔：从行里找到轮次容器、读回载体上的数，画在「用量 / 时刻」右边 |
| `uiWorkspace.startSession` 原型补丁 | 所有「新会话」入口的汇聚点；聊天模式下改道去开聊天会话 |
| `uiWorkspace.openWorkspace` 原型补丁 | 所有「切项目」入口的汇聚点；聊天模式下目标不是聊天工作区就拒绝 |
| `workspaces.list.getSnapshot` 原型补丁 | 工作模式下把聊天工作区从快照里投影掉（按身份缓存） |
| `sessions.list.getSnapshot` store 补丁 | 工作模式下把聊天会话从 `ids` 里去掉，避免它们掉进「未分组」 |
| `ctx.shortcuts.register` | `chat-ui.toggleMode`，默认 `primary+shift+KeyD` |
| `plugins.bundle.config` | 本包页面上的胶囊亮度滑块（纯浏览器显示偏好） |
| `sessions.list.subscribe` | 记住每种模式上次所在的会话 |
| `<html data-dcu-mode="chat">` | 模式相关的 CSS 靠它生效；插件卸载时移除 |

原型补丁而不是实例补丁是必要的：Cordis 发给每个使用方的是同一个实例的独立代理，侧边栏早在插件加载前就抓住了自己的那份。会话列表是唯一例外——它是对象字面量，没有共享原型，补丁直接打在对象自身。

## 几个关键实现决策

### 会话创建时点名预设

点胶囊左半「聊天」时，创建请求里直接指定 `chat`，而不是复用空白会话后再改预设——后者会被重组回部署默认预设。连点两次这个入口走的是同一条复用路径。

### 耗时行

一轮结束后，`conversation.chat.turnTail` 把四个数写在一个隐藏节点上，`conversation.chat.assistant-actions` 从行里找到轮次容器、读回载体上的数，画在「用量 / 时刻」那一行的右端。数字来自 DSH 已算好的轮次起止时间：满一分钟才出现「分」、满一小时才出现「小时」、秒永远出现；中断与出错的轮次分别显示「已中断，用时」「已出错，用时」。两种模式都有这一行。

### 模式投影与归档

工作模式对聊天工作区/会话的隐藏是视图层投影（`getSnapshot`），不是数据层删除；宿主侧注册、会话日志、目录都还在，只是前端不画。置顶与归档用 Host 全局的同一份集合，所以工作模式既然不画聊天会话，就没法从它的「已归档」视图里恢复一条聊天会话，要切回聊天模式。

### 快捷键与状态保存

快捷键先切模式，再打开该模式上次所在的会话；那个会话被归档/删掉或已不属于该模式时退到该模式最近更新的一条，一条都没有才新建。切走时把当前会话记进 `dsh.chat-ui.last-session` 供快捷键返回。模式、筛选档位与胶囊亮度都存在 localStorage，键名与取值见下方「配置项」。

## 对 DSH 内部结构的依赖

升级 DSH 时重点检查这几处；失败方向都是「功能退化」而非报错：

- 原生「新会话」按钮是侧边栏里的手写 JSX，外面没有槽位能替换，只能靠 CSS `button[class*="newSession"]{display:none}` 隐藏；DSH 改掉这个类名后按钮会重新出现（多一个按钮，但功能不受影响）。
- 胶囊靠 `:has()` 与几个 CSS-module 类名后缀（`panelList` / `panelRow` / `panelTitle` 等）成形；DSH 改名后两行退回普通面板行，点击与切换仍正常。需要 Chromium 105+。
- 两条导航锁和 Host 的预设锁依赖 `uiWorkspace.startSession` / `uiWorkspace.openWorkspace` / `agentPresets.select` 三个方法名；被改名或改签名时对应那条锁静默失效，不会连带报错。
- 预设与工作区都尽量兜底：`chat` 若在这套 DSH 里不存在，聊天会话会退回 profile 默认预设（边界随之失去意义）；工作区建不出来时弹目录选择框。
- 只服务 web profile；headless / tui / sdk 没有这些槽位，装了也没有界面。

## 配置项

| 名字 | 值 / 说明 |
| --- | --- |
| `dsh.chat-ui.mode` | 当前模式 `chat` / `work` |
| `dsh.chat-ui.last-session` | `{ chat, work }` 两种模式各自上次所在的会话 |
| `dsh.chat-ui.archived-filter` | `default` / `show` / `only` |
| `dsh.chat-ui.capsule-opacity` | 胶囊选中半边的不透明度，`0.2`–`1`，默认 `0.7` |
| 快捷键命令 id | `chat-ui.toggleMode`，默认 `Ctrl+Shift+D`，可在设置里改绑 |
| 聊天预设 | `chat`（`CHAT_PRESET`，DSH 自带，本插件不声明） |
| 聊天工作区目录 | `CHAT_DIRECTORY = 'chat-ui'`，默认 `~/.dsh/chat-ui`，标题由 Host 注册为「聊天」 |
| locale 命名空间 | `chatUI` |
| 列表时钟 / 每页条数 | 30 秒 / 20 行 |

## 改名与内部标识

改名要同步四处：`package.json`、`cordis.patch.yml` 的 `name` 与 `id`、`client.js` 里的 `load({ id })`，以及 profile 的 `bundles`。

内部标识集中在 `client.js` 顶部：`CHAT_PRESET`（`chat`）、`CHAT_DIRECTORY`（`chat-ui`）、`LOCALE_NS`（`chatUI`）、`MODE_KEY` / `LAST_SESSION_KEY` / `ARCHIVED_FILTER_KEY` / `CAPSULE_OPACITY_KEY`（`dsh.chat-ui.*`）、`MODE_ATTRIBUTE`（`data-dcu-mode`）、`dcu-` CSS 前缀。改一处要全量替换。

## 手动验证清单

1. 侧边栏顶部是「聊天 / 工作」胶囊，两半都能点；「插件」「自动化任务」「更多」保持原生。
2. 点左半直达输入框，预设是 `chat`，工具无 Shell、无文件读写、无子代理。
3. 聊天列表每行有相对时间、状态点和悬停动作；置顶、归档、三档筛选可用。
4. 点右半后列表还原成原生工作区浏览器，且没有「聊天」这一行。
5. 按 `Ctrl+Shift+D` 能回到刚才那一处。
6. 在工作模式给某预设「设为默认」，聊天会话的预设不变。
7. 轮次结束后页脚出现「用时」，与过程组抬头里的数字一致。
8. 在插件页调亮度后胶囊立刻变化，刷新后保持。
9. 卸载插件后胶囊消失、原生「新会话」按钮回来。

## 发布前提醒

`package.json` 尚未声明 `license`；对外发布前建议补 `LICENSE` 并加上 `"license"` 字段（`engines.dsh` 已声明）。
