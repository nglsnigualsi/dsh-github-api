# DSH GitHub API 插件

给 [DSH](https://github.com/deepseek-ai/deepseek-harness) 增加 GitHub API 能力：查询仓库、issue、PR、文件、提交、搜索，以及创建 issue。

凭据复用本机 `gh` CLI 的登录态（`~/.config/gh/hosts.yml`），也可用 `GITHUB_TOKEN` / `GH_TOKEN` 环境变量覆盖。token 不会出现在任何工具输出里。

## 安装

```bash
git clone <this-repo> /root/dsh-github-api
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

## 提供的工具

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
| `github_auth_status` | 检查凭据是否可用 |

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
