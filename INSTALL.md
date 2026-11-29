# 在其他机器上安装 dsh-github-api

本插件是标准的 DSH 插件包，有三种安装方式。**推荐第 1 种**（官方命令，最省事）。

前提：目标机器上已安装 DSH，并且 `gh` 已登录（`gh auth login`）。

---

## 方式 1：从 Git 仓库安装（推荐）

DSH 自带 `dsh plugin` 命令，它把参数转发给 pnpm。可以直接从 Git 地址装：

```bash
# 装进默认的 web profile
dsh plugin --profile web add github:nglsnigualsi/dsh-github-api

# 或者用 git+https 形式
dsh plugin --profile web add git+https://github.com/nglsnigualsi/dsh-github-api.git
```

如果你的 profile 不叫 `web`（比如 `dsh tui` 用的），把 `--profile web` 换成对应名字。

pnpm 需要能访问 GitHub。网络不通时用方式 2。

---

## 方式 2：本地目录 + link 安装（离线可用）

适合内网、或想改代码即时生效。

```bash
# 1. 克隆到本地
git clone https://github.com/nglsnigualsi/dsh-github-api.git ~/dsh-github-api

# 2. 用 link 方式装进 profile（建立符号链接，改代码立即生效）
dsh plugin --profile web add link:~/dsh-github-api
```

等价的手工做法是编辑 `~/.dsh/profiles/web/package.json`：

```json
{
  "dependencies": {
    "dsh-github-api": "link:/home/你的用户名/dsh-github-api"
  },
  "dsh": {
    "profile": {
      "bundles": [
        "...已有的...",
        "dsh-github-api"
      ]
    }
  }
}
```

**只加 dependencies 还不够**——必须同时在 `dsh.profile.bundles` 数组里加上包名，
否则插件不会被挂载。

---

## 方式 3：手工放置（不经过包管理器）

最原始但最可控，适合排查问题。

```bash
# 1. 放到固定位置
git clone https://github.com/nglsnigualsi/dsh-github-api.git /root/dsh-github-api

# 2. 注册到 builtin-plugins.json
```

编辑 `~/.dsh/builtin-plugins.json`，在 `plugins` 数组里追加：

```json
{
  "name": "dsh-github-api",
  "guestDirectory": "/root/dsh-github-api",
  "entrypoint": "lib/index.js",
  "internal": false
}
```

注意 `guestDirectory` 要用绝对路径，且该机器上 `~/.dsh/builtin-plugins.json`
的路径可能不同（macOS 常见 `~/.dsh/`，Windows 见下方）。

---

## 装完必须重启

三种方式都需要**重启 DSH** 才生效。重启后在新会话里能看到这些工具：

```
github_api  github_repo  github_my_repos  github_read_file
github_issues  github_pulls  github_commits  github_search
github_create_issue  github_auth_status
gh_cli  gh_help  gh_pr_create  gh_release_create
gh_workflow_run  gh_pr_status
```

验证：让智能体调用 `github_auth_status`，返回登录名即成功。

---

## 凭据要求

插件本身不存 token，运行时读取：

1. 环境变量 `GITHUB_TOKEN` 或 `GH_TOKEN`（优先）
2. `$GH_CONFIG_DIR/hosts.yml`
3. `~/.config/gh/hosts.yml`

所以目标机器上先要有可用的 `gh`：

```bash
gh auth login          # 交互式登录
gh auth status         # 确认已登录
```

**`gh` 二进制路径：插件会自动找，无需配置。**

探测顺序：

1. 环境变量 `DSH_GH_BIN_WRAPPER`（想强制指定时才用）
2. 从 `PATH` 里找 `gh`（Windows 会按 `PATHEXT` 试 `.exe`/`.cmd` 等后缀）
3. 各平台常见安装位置：

| 平台 | 候选路径 |
|---|---|
| Windows | `C:\Program Files\GitHub CLI\gh.exe`、WinGet 包目录、`%LOCALAPPDATA%\Microsoft\WinGet\Links\gh.exe`、Scoop `shims\gh.exe` |
| macOS | `/opt/homebrew/bin/gh`（Apple Silicon）、`/usr/local/bin/gh` |
| Linux | `/usr/bin/gh`、`/usr/local/bin/gh`、`~/.local/bin/gh` |
| DSHA 容器 | `/opt/gh/bin/gh`、`/root/dsh-bin/gh` |

找到的路径会缓存 5 分钟。想确认找没找到，调用 `github_auth_status`，
它会输出：`gh 可执行文件：<路径>（平台/架构）`。

---

## 各平台差异

| 平台 | 注意点 |
|---|---|
| Linux / macOS | 按上面做即可 |
| Windows | `~/.dsh` 在 `%USERPROFILE%\.dsh`；路径用正斜杠或双反斜杠 |
| 容器内 | 确保 `gh` 在 PATH 里，或显式设 `DSH_GH_BIN_WRAPPER` |

Windows 下 `link:` 依赖需要开发者模式或管理员权限，建议改用方式 1 或 3。

---

## 卸载

```bash
dsh plugin --profile web remove dsh-github-api
```

手工安装的则从 `builtin-plugins.json` 里删掉那一项。

---

## 常见问题

**装完没看到工具**
- 确认 `dsh.profile.bundles` 里加了包名（方式 2 最容易漏这步）
- 确认已重启 DSH
- 看启动日志有没有插件加载错误

**`gh_cli` 报 GH_NOT_FOUND**
- 说明没装 gh，或装在非常规位置
- 先跑 `gh --version` 确认命令能用
- 如果 `gh --version` 正常但插件找不到，再设 `DSH_GH_BIN_WRAPPER` 指向完整路径
- 注意：`github_api` 等 REST 工具不依赖 gh，即使这个报错它们也能用

**`github_api` 报 NO_TOKEN**
- 跑 `gh auth login`，或设 `GITHUB_TOKEN`

**`gh_cli` 报 GH_DENIED**
- 该子命令在拒绝名单里（如 `gh auth token`、`gh repo delete`），这是有意的安全设计

---

## 安全说明

`gh_cli` 不是无限制 shell：

- 参数按**数组**传，不经过 shell，无注入风险
- **白名单**：只允许 pr/issue/release/workflow/run/repo/gist/org/search/label/api
- **硬性拒绝**：`gh auth token`（会打印 token）、`gh auth login/logout`、
  `gh config`、`gh secret`/`variable`/`ssh-key`、`gh repo delete/archive/rename/transfer`

token 只在内存里缓存 60 秒，不写磁盘，不出现在任何工具输出中。
