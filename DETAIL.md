# GitHub API 插件

为 DSH 提供 GitHub 能力：查询仓库、Issue、PR、文件、提交、搜索，以及通过 gh CLI 创建 PR、发 Release、触发 workflow。

**在插件详情页可直接看到「GitHub 连接」面板**：实时显示登录状态；未登录时点击「一键登录 GitHub」即可发起设备码授权，页面展示一次性设备码与授权链接并自动检测结果，无需在终端运行命令。

---

## 当前状态

插件本身是**跑在 DSH 主机侧的**，它的 GitHub 能力依赖两样东西：

| 依赖 | 作用 | 缺了会怎样 |
|---|---|---|
| **凭据**（token） | 调 api.github.com 鉴权 | `github_*` 工具全部报 `NO_TOKEN` |
| **gh 可执行文件** | 跑 `gh` 子命令 | `gh_cli` 等报 `GH_NOT_FOUND`，但 `github_*` 仍可用 |

### 怎么查当前状态

让智能体调用这两个工具：

```
github_auth_status      → 凭据是否有效 + gh 路径
```

返回示例：

```
gh 可执行文件：C:\Program Files\GitHub CLI\gh.exe（win32/x64）

{
  "authenticated": true,
  "login": "你的用户名"
}
```

### 如果未登录

凭据缺失时会返回：

> 未找到 GitHub 凭据。请运行 `gh auth login`，或设置环境变量 GITHUB_TOKEN。

---

## 登录入口

### 方式一：插件页面一键登录（推荐）

打开插件详情页 →「GitHub 连接」→ 点击 **一键登录 GitHub**，页面会显示一次性设备码和授权链接：

1. 复制设备码，点「打开授权页」在浏览器打开 GitHub 设备授权页
2. 输入设备码并确认授权
3. 回到插件页面，状态会自动更新为已登录（无需点「重新检查」）

> 插件还兼容旧版 gh（例如 2.45 不支持 `--json`），状态检测会自动回退到文本解析，并通过 GitHub API 校验凭据。

### 方式二：gh 命令行登录（备用）

在**运行 DSH 的那台机器**上打开终端：

```bash
gh auth login
```

按提示选择：

1. `GitHub.com`
2. `HTTPS`
3. `Login with a web browser`（或粘贴 token）
4. 浏览器里完成授权

登录后**重启 DSH**（或等 5 分钟缓存过期）。

```bash
gh auth status      # 确认已登录
```

### 方式二：用环境变量提供 token

不想装 gh 也行，去 [github.com/settings/tokens](https://github.com/settings/tokens) 生成一个 token（勾选 `repo`，按需加 `workflow`），然后：

**Windows PowerShell**

```powershell
[Environment]::SetEnvironmentVariable('GITHUB_TOKEN', 'ghp_你的token', 'User')
```

**macOS / Linux**

```bash
echo 'export GITHUB_TOKEN=ghp_你的token' >> ~/.bashrc
```

设置后重启 DSH。

### 方式三：只读场景用公共 token

如果你只想读公开仓库，不登录也能用一部分能力——但本插件按需鉴权，**仍需至少一个 token**。可以生成一个无任何权限的 token 仅满足鉴权。

---

## 安装 gh（如果还没有）

| 平台 | 命令 |
|---|---|
| **Windows** | `winget install --id GitHub.cli` |
| **macOS** | `brew install gh` |
| **Ubuntu/Debian** | `sudo apt install gh` |
| **Fedora** | `sudo dnf install gh` |
| **Arch** | `sudo pacman -S github-cli` |

装完**关闭并重开终端**，让 PATH 生效。

插件会自动找到 gh，无需配置路径。查找顺序：

1. `DSH_GH_BIN_WRAPPER` 环境变量
2. `PATH` 里的 `gh`
3. 常见安装位置（`Program Files\GitHub CLI`、WinGet、Scoop、Homebrew、`/usr/bin` 等）

想强制指定：

```powershell
[Environment]::SetEnvironmentVariable('DSH_GH_BIN_WRAPPER', 'C:\完整\路径\gh.exe', 'User')
```

---

## 可用工具

### REST API 层（只需要 token）

| 工具 | 说明 |
|---|---|
| `github_api` | 通用 REST 调用，任意端点 + 任意方法 |
| `github_repo` | 仓库概览 |
| `github_my_repos` | 仓库列表 |
| `github_read_file` | 读文件内容 |
| `github_issues` | Issue 列表 |
| `github_pulls` | PR 列表 |
| `github_commits` | 提交历史 |
| `github_search` | 搜索仓库 / Issue / 代码 |
| `github_create_issue` | 创建 Issue |
| `github_push_files` | **批量提交文件**（blob→tree→commit→ref 全自动，含删除） |
| `github_auth_status` | 查状态（凭据 + gh 路径） |

### gh CLI 层（需要 gh 可执行文件）

| 工具 | 说明 |
|---|---|
| `gh_cli` | 通用 gh 子命令（白名单） |
| `gh_help` | 查子命令用法 |
| `gh_pr_create` | 创建 PR |
| `gh_release_create` | 创建 Release |
| `gh_workflow_run` | 触发 Actions |
| `gh_pr_status` | PR 状态 + CI 检查 |

---

## 安全说明

- token 只在内存缓存 60 秒，**不写磁盘**
- 任何工具输出都**不含 token**
- `gh_cli` 参数按数组传递，**不经过 shell**，无注入风险
- 白名单限制子命令；`gh auth token`（会打印 token）、`gh repo delete` 等被硬性拒绝

---

## 卸载

```bash
dsh plugin --profile web remove dsh-github-api
```

---

## 许可

MIT
