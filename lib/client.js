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
.ghapi-btn:disabled{opacity:.55;cursor:default}
.ghapi-device{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-subtle)}
.ghapi-code-big{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:20px;letter-spacing:2px;font-weight:600;color:var(--dsw-alias-label-primary);user-select:all}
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
    const LOGIN_START_URL = '/api/dsh-github-api/login/start'
    const LOGIN_STATE_URL = '/api/dsh-github-api/login/state'
    const LOGIN_CANCEL_URL = '/api/dsh-github-api/login/cancel'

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

    /**
     * 插件页面内的网页登录状态机：
     * idle -> starting -> waiting（展示设备码和链接）-> done / failed / cancelled。
     * 每 2 秒向宿主查询一次当前登录会话，完成后自动刷新登录状态。
     */
    function useGithubLogin(onDone) {
      const [login, setLogin] = React.useState({
        state: 'idle', code: null, url: null, error: null, login: null,
      })
      const [busy, setBusy] = React.useState(false)

      const post = React.useCallback(async (url) => {
        const res = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' } })
        const json = await res.json().catch(() => null)
        if (!res.ok || !json || json.ok === false) throw new Error((json && (json.message || json.error)) || ('HTTP ' + res.status))
        return json
      }, [])

      const start = React.useCallback(async () => {
        setBusy(true)
        try {
          const json = await post(LOGIN_START_URL)
          setLogin(json)
        } catch (err) {
          setLogin({ state: 'failed', code: null, url: null, error: err.message || String(err), login: null })
        } finally {
          setBusy(false)
        }
      }, [post])

      const cancel = React.useCallback(async () => {
        try {
          const json = await post(LOGIN_CANCEL_URL)
          setLogin(json)
        } catch (err) {
          setLogin((prev) => ({ ...prev, state: 'failed', error: err.message || String(err) }))
        }
      }, [post])

      React.useEffect(() => {
        if (login.state !== 'starting' && login.state !== 'waiting') return undefined
        let stopped = false
        const poll = async () => {
          try {
            const res = await fetch(LOGIN_STATE_URL, { credentials: 'same-origin', headers: { accept: 'application/json' }, cache: 'no-store' })
            const json = await res.json().catch(() => null)
            if (stopped || !res.ok || !json || json.ok === false) return
            setLogin(json)
            if (json.state === 'done') onDone && onDone()
          } catch {
            /* 下一轮再试 */
          }
        }
        const timer = setInterval(poll, 2000)
        return () => { stopped = true; clearInterval(timer) }
      }, [login.state, onDone])

      return { login, busy, start, cancel }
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
      const loginFlow = useGithubLogin(status.reload)

      const data = status.data
      const authed = Boolean(data && data.auth && data.auth.loggedIn && !data.auth.error)
      const ghFound = Boolean(data && data.gh && data.gh.found)
      const loginActive = loginFlow.login.state === 'starting' || loginFlow.login.state === 'waiting'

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
                      : '未登录（点击下方一键登录）')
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
              (!authed || loginActive)
                ? jsx.jsxs('div', {
                    style: { display: 'flex', flexDirection: 'column', gap: '6px' },
                    children: [
                      jsx.jsx('span', { className: 'ghapi-key', children: authed ? '切换账号' : '登录入口' }),
                      ghFound
                        ? jsx.jsxs('div', {
                            className: 'ghapi-actions',
                            children: [
                              jsx.jsx('button', {
                                type: 'button',
                                className: 'ghapi-btn primary',
                                disabled: loginFlow.busy || loginActive,
                                onClick: () => loginFlow.start(),
                                children: loginActive ? '登录中…' : (authed ? '重新登录 GitHub' : '一键登录 GitHub'),
                              }),
                              loginActive
                                ? jsx.jsx('button', {
                                    type: 'button',
                                    className: 'ghapi-btn',
                                    onClick: () => loginFlow.cancel(),
                                    children: '取消登录',
                                  })
                                : null,
                            ],
                          })
                        : jsx.jsx('p', {
                            className: 'ghapi-note',
                            children: '未找到 gh 命令行，安装后才能使用一键登录；也可以直接设置 GITHUB_TOKEN 环境变量。',
                          }),
                      loginFlow.login.state === 'starting'
                        ? jsx.jsx('p', { className: 'ghapi-note', children: '正在向 GitHub 申请设备码…' })
                        : null,
                      loginActive && loginFlow.login.code
                        ? jsx.jsxs('div', {
                            className: 'ghapi-device',
                            children: [
                              jsx.jsx('span', { className: 'ghapi-note', children: '在浏览器打开下面的链接，输入一次性设备码完成授权：' }),
                              jsx.jsx('code', { className: 'ghapi-code-big', children: loginFlow.login.code }),
                              jsx.jsxs('div', {
                                className: 'ghapi-actions',
                                children: [
                                  jsx.jsx('button', {
                                    type: 'button',
                                    className: 'ghapi-btn',
                                    onClick: () => copy(loginFlow.login.code, 'device-code'),
                                    children: copied === 'device-code' ? '已复制' : '复制设备码',
                                  }),
                                  jsx.jsx('button', {
                                    type: 'button',
                                    className: 'ghapi-btn',
                                    onClick: () => copy(loginFlow.login.url || 'https://github.com/login/device', 'device-url'),
                                    children: copied === 'device-url' ? '已复制链接' : '复制授权链接',
                                  }),
                                ],
                              }),
                              jsx.jsx('a', {
                                className: 'ghapi-btn',
                                href: loginFlow.login.url || 'https://github.com/login/device',
                                target: '_blank',
                                rel: 'noopener noreferrer',
                                style: { textDecoration: 'none' },
                                children: '打开授权页',
                              }),
                              jsx.jsx('span', { className: 'ghapi-note', children: '本页会自动检测授权结果，完成后无需再点「重新检查」。' }),
                            ],
                          })
                        : null,
                      loginFlow.login.state === 'failed' && loginFlow.login.error
                        ? jsx.jsx('p', { className: 'ghapi-note', children: '登录失败：' + loginFlow.login.error })
                        : null,
                      jsx.jsx('p', {
                        className: 'ghapi-note',
                        children: '也可以手动执行 gh auth login，或用环境变量 GITHUB_TOKEN 提供 token。',
                      }),
                    ],
                  })
                : null,

              authed && !loginActive
                ? jsx.jsxs('div', {
                    className: 'ghapi-actions',
                    children: [
                      jsx.jsx('button', {
                        type: 'button',
                        className: 'ghapi-btn',
                        disabled: loginFlow.busy,
                        onClick: () => loginFlow.start(),
                        children: '换账号登录',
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
