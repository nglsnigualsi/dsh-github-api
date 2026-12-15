# DSH GitHub API 插件

给 [DSH](https://github.com/deepseek-ai/deepseek-harness) 增加 GitHub API 能力：查询仓库、issue、PR、文件、提交、搜索，以及创建 issue。

凭据复用本机 `gh` CLI 的登录态（`~/.config/gh/hosts.yml`），也可用 `GITHUB_TOKEN` / `GH_TOKEN` 环境变量覆盖。token 不会出现在任何工具输出里。

插件详情页的「GitHub 连接」面板会实时显示登录状态；未登录或需要换账号时，直接点「一键登录 GitHub」，页面会展示一次性设备码和授权链接，同时自动检测授权结果，无需再在终端运行 `gh auth login`。

## 安装

```bash
# 已装 DSH 的话，一条命令
dsh plugin --profile web add github:nglsnigualsi/dsh-github-api
```

详细说明（含 Windows / macOS / Linux 差异）见 [INSTALL.md](INSTALL.md)。

### 手工安装

```bash
git clone https://github.com/nglsnigualsi/dsh-github-api.git /root/dsh-github-api
```

在 `~/.dsh/builtin-plugins.json` 的 `plugins` 数组里加一行：

```json
{
  "name": "dsh-github-api",
  "guestDirectory": "/root/dsh-github-api",
  "entrypoint": "lib/index.js",
  "internal": false
}
```

重启 DSH 后生效。

### gh 自动探测

插件自己找 `gh` 可执行文件，无需配置：

1. `DSH_GH_BIN_WRAPPER` 环境变量（想强制指定时才用）
2. `PATH` 里的 `gh`（Windows 自动试 `.exe`/`.cmd`）
3. 各平台常见位置（`Program Files\GitHub CLI`、WinGet 目录、Scoop shims、Homebrew、`/usr/bin` 等）

调用 `github_auth_status` 可查看探测结果。

## 提供的工具

分两层：**REST API 层**（直接调 api.github.com）与 **gh CLI 层**（跑本机 gh 二进制）。

### REST API 层

| 工具 | 说明 |
|---|---|
| `github_api` | 通用 REST 调用：任意端点 + 任意方法（GET/POST/PATCH/PUT/DELETE） |
| `github_repo` | 仓库概览（星数、语言、默认分支等） |
| `github_my_repos` | 当前账号可访问的仓库，按更新时间排序 |
| `github_read_file` | 读取仓库文件内容（支持指定 ref） |
| `github_issues` | Issue 列表（可按状态、标签过滤） |
| `github_pulls` | Pull Request 列表 |
| `github_commits` | 提交历史 |
| `github_search` | 搜索仓库 / issue / 代码 |
| `github_create_issue` | 创建 issue（写操作） |
| `github_push_files` | 批量提交多个文件到仓库（Git Data API，支持删除） |
| `github_auth_status` | 检查凭据是否可用 |

插件详情页的状态接口 `/api/dsh-github-api/status` 兼容新旧版 gh：新版使用 `gh auth status --json hosts`，旧版（如 2.45）自动回退到 `gh auth status` 文本输出解析，并再调用 `/user` 校验凭据。

### gh CLI 层

CLI 能做的事 REST 往往要拼很多请求，所以单独暴露一层：

| 工具 | 说明 |
|---|---|
| `gh_cli` | 通用 gh 子命令执行（白名单） |
| `gh_help` | 查某子命令用法 |
| `gh_pr_create` | 创建 Pull Request |
| `gh_release_create` | 创建 Release（可上传附件） |
| `gh_workflow_run` | 触发 GitHub Actions workflow |
| `gh_pr_status` | PR 状态与 CI 检查 |

`gh_cli` 示例：

```js
gh_cli({ args: ['pr', 'list', '--repo', 'owner/repo', '--json', 'number,title'] })
gh_cli({ args: ['run', 'list', '--repo', 'owner/repo', '--limit', '5'] })
gh_cli({ args: ['repo', 'clone', 'owner/repo', '--', '/tmp/repo'] })
```

## gh CLI 的安全边界

`gh_cli` 不是无限制的 shell。它按数组传参（不经过 shell），并有两道闸：

**一级：白名单** —— 只允许 `pr` / `issue` / `release` / `workflow` / `run` / `repo` / `gist` / `org` / `search` / `label` / `api` 等前缀。

**二级：硬性拒绝** —— 以下即使在白名单内也会被拒：

| 禁止 | 原因 |
|---|---|
| `gh auth token` | 会直接打印 token |
| `gh auth login/logout/switch` | 改变凭据状态 |
| `gh config` / `extension` / `alias` | 修改 CLI 行为 |
| `gh secret` / `variable` / `ssh-key` | 触碰敏感数据 |
| `gh repo delete/archive/rename/transfer` | 不可逆 |

## 设计要点

- **默认只读安全**：除 `github_create_issue` 外都是读操作；写操作需在 `github_api` 里显式传 `method`
- **输出有上限**：单次最多约 6 万字符，超出截断并提示
- **不缓存 token 到磁盘**：内存缓存 60 秒
- **token 自动脱敏**：`github_auth_status` 只返回登录名，不返回 token

## 示例

```js
// 通用调用：列出某仓库最新 5 个 release
github_api({
  path: '/repos/octocat/Hello-World/releases',
  query: { per_page: 5 }
})

// 读文件（返回纯文本）
github_read_file({
  repo: 'nglsnigualsi/ct189',
  path: 'README.md',
  ref: 'master'
})

// 搜索代码
github_search({
  kind: 'code',
  query: 'appId=cloud language:javascript'
})
```

## 依赖

DSH 的 `@deepseek-ai/dsh-tools`（提供 `defineTool`）。运行在 DSH 主机侧，不依赖沙箱。

## 许可

MIT
