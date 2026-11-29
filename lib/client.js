window.__ModuleLoader__.load({
  id: 'dsh-github-api',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const jsx = require('react/jsx-runtime')

    /* ---------------- 样式 ---------------- */
    const CSS = `
.ghapi-card{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border:.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-base)}
.ghapi-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.ghapi-title{margin:0;font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary)}
.ghapi-row{display:flex;align-items:center;gap:8px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);flex-wrap:wrap}
.ghapi-key{color:var(--dsw-alias-label-tertiary);min-width:88px;flex:none}
.ghapi-val{color:var(--dsw-alias-label-primary);word-break:break-all}
.ghapi-dot{width:7px;height:7px;border-radius:50%;flex:none;display:inline-block}
.ghapi-dot.ok{background:#3fb950}
.ghapi-dot.warn{background:#d29922}
.ghapi-dot.bad{background:#f85149}
.ghapi-tag{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:12px;line-height:18px;border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-subtle)}
.ghapi-code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;padding:1px 5px;border-radius:4px;background:var(--dsw-alias-bg-subtle);border:.5px solid var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}
.ghapi-note{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);margin:0}
.ghapi-steps{margin:0;padding-left:18px;font-size:12.5px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.ghapi-steps li{margin:3px 0}
.ghapi-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:2px}
.ghapi-btn{font:inherit;font-size:12.5px;padding:5px 11px;border-radius:7px;cursor:pointer;border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.ghapi-btn:hover{background:var(--dsw-alias-bg-subtle)}
.ghapi-btn.primary{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);border-color:transparent}
.ghapi-btn.primary:hover{opacity:.88}
.ghapi-hidden{display:none}
`

    const STYLE_ID = 'dsh-github-api/detail.css'
    function ensureStyle() {
      if (typeof document === 'undefined') return
      if (document.querySelector('style[data-plugin-css="' + STYLE_ID + '"]')) return
      const tag = document.createElement('style')
      tag.dataset.plugin = 'dsh-github-api'
      tag.dataset.pluginCss = STYLE_ID
      tag.textContent = CSS
      document.head.appendChild(tag)
    }

    /* ---------------- 状态检测 ----------------
     * 详情页是纯前端渲染，拿不到 Node 侧的进程环境。
     * 这里只能给出「怎么查 / 怎么登录」，真正的实时状态由 github_auth_status 工具返回。
     * 所以 UI 定位是：清晰的依赖说明 + 可复制的命令。
     */
    function useCopy() {
      const [copied, setCopied] = React.useState('')
      const copy = React.useCallback((text, key) => {
        const done = () => {
          setCopied(key)
          setTimeout(() => setCopied((cur) => (cur === key ? '' : cur)), 1600)
        }
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(fallback)
          } else {
            fallback()
          }
        } catch {
          fallback()
        }
        function fallback() {
          try {
            const ta = document.createElement('textarea')
            ta.value = text
            ta.style.position = 'fixed'
            ta.style.opacity = '0'
            document.body.appendChild(ta)
            ta.select()
            document.execCommand('copy')
            ta.remove()
            done()
          } catch {
            /* 复制失败就不提示 */
          }
        }
      }, [])
      return { copied, copy }
    }

    const STATUS_URL = '/api/dsh-github-api/status'

    /**
     * 拉取宿主侧计算的状态。
     * 返回 { loading, error, data, reload }。
     */
    function useGithubStatus() {
      const [state, setState] = React.useState({ phase: 'loading', data: null, error: null })
      const load = React.useCallback(() => {
        let cancelled = false
        setState((prev) => ({ phase: prev.data ? 'refreshing' : 'loading', data: prev.data, error: null }))
        fetch(STATUS_URL, { credentials: 'same-origin', headers: { accept: 'application/json' } })
          .then(async (res) => {
            const text = await res.text()
            let json = null
            try { json = text ? JSON.parse(text) : null } catch { /* 非 JSON */ }
            if (!res.ok) throw new Error((json && json.message) || ('HTTP ' + res.status))
            if (!json || json.error) throw new Error((json && json.message) || '状态接口返回异常')
            if (!cancelled) setState({ phase: 'ready', data: json, error: null })
          })
          .catch((err) => {
            if (!cancelled) setState((prev) => ({ phase: 'error', data: prev.data, error: err.message || String(err) }))
          })
        return () => { cancelled = true }
      }, [])
      React.useEffect(() => {
        const cancel = load()
        return cancel
      }, [load])
      return { ...state, reload: load }
    }

    function Row(props) {
      const { label, tone, children } = props
      return jsx.jsxs('div', {
        className: 'ghapi-row',
        children: [
          jsx.jsx('span', { className: 'ghapi-key', children: label }),
          tone ? jsx.jsx('span', { className: 'ghapi-dot ' + tone }) : null,
          jsx.jsx('span', { className: 'ghapi-val', children }),
        ],
      })
    }

    function CommandRow(props) {
      const { cmd, hint, copyState, onCopy, id } = props
      return jsx.jsxs('div', {
        className: 'ghapi-row',
        children: [
          jsx.jsx('code', { className: 'ghapi-code', children: cmd }),
          jsx.jsx('button', {
            type: 'button',
            className: 'ghapi-btn',
            onClick: () => onCopy(cmd, id),
            children: copyState === id ? '已复制' : '复制',
          }),
          hint ? jsx.jsx('span', { className: 'ghapi-note', children: hint }) : null,
        ],
      })
    }

    /**
     * 详情页区块：依赖状态说明 + 登录入口。
     * subject 由宿主传入，含当前插件包信息。
     */
    function StatusLine(props) {
      const { phase, error } = props
      if (phase === 'loading') {
        return jsx.jsxs('div', {
          className: 'ghapi-row',
          children: [
            jsx.jsx('span', { className: 'ghapi-key', children: '状态' }),
            jsx.jsx('span', { className: 'ghapi-dot warn' }),
            jsx.jsx('span', { className: 'ghapi-val', children: '正在检查…' }),
          ],
        })
      }
      if (phase === 'error') {
        return jsx.jsxs('div', {
          className: 'ghapi-row',
          children: [
            jsx.jsx('span', { className: 'ghapi-key', children: '状态' }),
            jsx.jsx('span', { className: 'ghapi-dot bad' }),
            jsx.jsx('span', { className: 'ghapi-val', children: '检查失败：' + (error || '未知错误') }),
          ],
        })
      }
      return null
    }

    /**
     * 详情页区块：GitHub 连接状态 + 登录入口。
     * 状态来自宿主侧 /api/dsh-github-api/status（真实环境信息）。
     */
    /** 本插件的包名，用于在详情页判断当前 subject 是不是自己。 */
    const PACKAGE_NAME = 'dsh-github-api'

    /**
     * 判断详情页当前展示的是不是本插件。
     *
     * 官方约定（dsh-client-ui-plugin-manager README）：
     *   plugins.detail.* 是「对自己没有的包有话说」的插槽，渲染时传入该页面的 subject：
     *     { kind: 'bundle', pkg }        组合包页
     *     { kind: 'row',    pkg, row }   行页
     *     { kind: 'item',   id }         官方插件页
     *   「条目对无话可说的 subject 返回 null」——归属判断本来就该由贡献者做。
     *
     * 所以这里按文档给出的字段：pkg.name / row.name / id 判断。
     */
    function subjectNames(subject) {
      if (!subject || typeof subject !== 'object') return []
      const names = []
      const push = (v) => { if (typeof v === 'string' && v) names.push(v) }
      push(subject.id)
      if (subject.pkg && typeof subject.pkg === 'object') push(subject.pkg.name)
      if (subject.row && typeof subject.row === 'object') push(subject.row.name)
      push(subject.name)
      return names
    }

    function isOwnSubject(subject) {
      return subjectNames(subject).some((name) =>
        name === PACKAGE_NAME
        || name.startsWith(PACKAGE_NAME + '@')
        || name.endsWith('/' + PACKAGE_NAME),
      )
    }

    function GithubApiDetailSection(props) {
      // 注意：Hook 必须在所有分支之前无条件调用，所以先算好归属再决定渲染内容
      const own = isOwnSubject(props && props.subject)
      if (!own) return null
      return jsx.jsx(GithubApiDetailBody, props)
    }

    function GithubApiDetailBody(props) {
      ensureStyle()
      const { copied, copy } = useCopy()
      const [open, setOpen] = React.useState(true)
      const status = useGithubStatus()

      const data = status.data
      const authed = Boolean(data && data.auth && data.auth.loggedIn && !data.auth.error)
      const ghFound = Boolean(data && data.gh && data.gh.found)

      let dotClass = 'warn'
      let text = '检查中…'
      if (status.phase === 'error') {
        dotClass = 'bad'
        text = '无法获取状态'
      } else if (data) {
        if (authed) {
          dotClass = 'ok'
          text = '已登录：' + data.auth.login + (data.auth.name ? '（' + data.auth.name + '）' : '')
        } else if (data.auth.error) {
          dotClass = 'bad'
          text = data.auth.error
        } else {
          dotClass = 'bad'
          text = '未登录'
        }
      }

      return jsx.jsxs('div', {
        className: 'ghapi-card',
        children: [
          jsx.jsxs('div', {
            className: 'ghapi-head',
            children: [
              jsx.jsxs('h3', {
                className: 'ghapi-title',
                children: [
                  'GitHub 连接',
                  jsx.jsxs('span', {
                    className: 'ghapi-tag',
                    style: { marginLeft: '8px' },
                    children: [
                      jsx.jsx('span', { className: 'ghapi-dot ' + dotClass }),
                      authed ? '已连接' : '待配置',
                    ],
                  }),
                ],
              }),
              jsx.jsxs('div', {
                style: { display: 'flex', gap: '8px' },
                children: [
                  jsx.jsx('button', {
                    type: 'button',
                    className: 'ghapi-btn',
                    disabled: status.phase === 'loading' || status.phase === 'refreshing',
                    onClick: () => status.reload(),
                    children: status.phase === 'refreshing' ? '检查中…' : '重新检查',
                  }),
                  jsx.jsx('button', {
                    type: 'button',
                    className: 'ghapi-btn',
                    onClick: () => setOpen((v) => !v),
                    children: open ? '收起' : '展开',
                  }),
                ],
              }),
            ],
          }),

          jsx.jsx(StatusLine, { phase: status.phase, error: status.error }),

          jsx.jsx('div', {
            className: 'ghapi-row',
            children: [
              jsx.jsx('span', { className: 'ghapi-key', children: 'GitHub 账号' }),
              jsx.jsx('span', { className: 'ghapi-dot ' + dotClass }),
              jsx.jsx('span', {
                className: 'ghapi-val',
                children: data
                  ? (authed
                      ? data.auth.login + (data.auth.publicRepos != null ? ' · 公开仓库 ' + data.auth.publicRepos + ' 个' : '')
                      : '未登录（运行动作见下方登录入口）')
                  : text,
              }),
            ],
          }),

          jsx.jsx('div', {
            className: 'ghapi-row',
            children: [
              jsx.jsx('span', { className: 'ghapi-key', children: 'gh 命令行' }),
              jsx.jsx('span', { className: 'ghapi-dot ' + (data ? (ghFound ? 'ok' : 'warn') : 'warn') }),
              jsx.jsx('span', {
                className: 'ghapi-val',
                children: data
                  ? (ghFound ? (data.gh.path || '已找到') : '未找到（仅 CLI 类工具不可用）')
                  : '检查中…',
              }),
            ],
          }),

          data && data.auth && data.auth.scopes
            ? jsx.jsx('div', {
                className: 'ghapi-row',
                children: [
                  jsx.jsx('span', { className: 'ghapi-key', children: 'Token 权限' }),
                  jsx.jsx('span', { className: 'ghapi-val', children: jsx.jsx('code', { className: 'ghapi-code', children: data.auth.scopes }) }),
                ],
              })
            : null,

          jsx.jsxs('div', {
            className: open ? '' : 'ghapi-hidden',
            style: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '2px' },
            children: [
              !authed
                ? jsx.jsxs('div', {
                    style: { display: 'flex', flexDirection: 'column', gap: '6px' },
                    children: [
                      jsx.jsx('span', { className: 'ghapi-key', children: '登录入口' }),
                      jsx.jsxs('ol', {
                        className: 'ghapi-steps',
                        children: [
                          jsx.jsx('li', { children: '在运行 DSHA 的机器上打开终端' }),
                          jsx.jsx('li', { children: '执行下方命令，按提示在浏览器完成授权' }),
                          jsx.jsx('li', { children: '回到本页点「重新检查」，或重启 DSHA' }),
                        ],
                      }),
                      jsx.jsx(CommandRow, {
                        cmd: 'gh auth login',
                        hint: '推荐方式',
                        id: 'login',
                        copyState: copied,
                        onCopy: copy,
                      }),
                      jsx.jsx('p', {
                        className: 'ghapi-note',
                        children: '没有 gh 也可以：用环境变量提供 token（Windows 示例）。',
                      }),
                      jsx.jsx(CommandRow, {
                        cmd: 'setx GITHUB_TOKEN "ghp_你的token"',
                        hint: 'macOS/Linux 用 export GITHUB_TOKEN=...',
                        id: 'tok',
                        copyState: copied,
                        onCopy: copy,
                      }),
                    ],
                  })
                : null,

              // 已登录时展示 gh 报告的凭据来源（只读，不含 token）
              authed && data && data.auth.tokenSource
                ? jsx.jsx('p', {
                    className: 'ghapi-note',
                    children: '凭据由 gh 管理：' + data.auth.tokenSource,
                  })
                : null,

              !ghFound
                ? jsx.jsxs('div', {
                    style: { display: 'flex', flexDirection: 'column', gap: '6px' },
                    children: [
                      jsx.jsx('span', { className: 'ghapi-key', children: '安装 gh' }),
                      jsx.jsx(CommandRow, {
                        cmd: 'winget install --id GitHub.cli',
                        hint: 'Windows',
                        id: 'gh-win',
                        copyState: copied,
                        onCopy: copy,
                      }),
                      jsx.jsx(CommandRow, {
                        cmd: 'brew install gh',
                        hint: 'macOS',
                        id: 'gh-mac',
                        copyState: copied,
                        onCopy: copy,
                      }),
                      jsx.jsx(CommandRow, {
                        cmd: 'sudo apt install gh',
                        hint: 'Ubuntu / Debian',
                        id: 'gh-linux',
                        copyState: copied,
                        onCopy: copy,
                      }),
                    ],
                  })
                : null,

              authed && ghFound
                ? jsx.jsx('p', {
                    className: 'ghapi-note',
                    children: '一切就绪，17 个工具可用（11 个 REST + 6 个 CLI）。',
                  })
                : null,

              jsx.jsxs('div', {
                className: 'ghapi-row',
                style: { borderTop: '.5px solid var(--dsw-alias-border-l3)', paddingTop: '8px' },
                children: [
                  jsx.jsx('span', { className: 'ghapi-key', children: '安全' }),
                  jsx.jsx('span', {
                    className: 'ghapi-val',
                    children: 'token 仅内存缓存 60 秒，不写盘、不出现在工具输出；gh 子命令走白名单，禁止 auth token 等泄密操作。',
                  }),
                ],
              }),

              data && data.checkedAt
                ? jsx.jsx('p', {
                    className: 'ghapi-note',
                    children: '检查时间：' + new Date(data.checkedAt).toLocaleString(),
                  })
                : null,
            ],
          }),
        ],
      })
    }

    /* ---------------- 注册 ---------------- */

    function apply(ctx) {
      ctx.slots.inject('plugins.detail.section', () =>
        ctx.slots.register(
          {
            name: 'plugins.detail.section',
            id: 'dsh-github-api-status',
            locale: 'dsh-github-api',
          },
          GithubApiDetailSection,
        ),
      )
    }

    exports.apply = apply
    exports.inject = ['slots']
    exports.GithubApiDetailSection = GithubApiDetailSection
    return module.exports
  },
})
