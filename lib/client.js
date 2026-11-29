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
    function GithubApiDetailSection(props) {
      ensureStyle()
      const { copied, copy } = useCopy()
      const [open, setOpen] = React.useState(true)
      const subject = props && props.subject ? props.subject : {}
      const pkgName = subject.name || 'dsh-github-api'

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
                  jsx.jsx('span', {
                    className: 'ghapi-tag',
                    style: { marginLeft: '8px' },
                    children: [jsx.jsx('span', { className: 'ghapi-dot ok' }), '16 个工具'],
                  }),
                ],
              }),
              jsx.jsx('button', {
                type: 'button',
                className: 'ghapi-btn',
                onClick: () => setOpen((v) => !v),
                children: open ? '收起' : '展开',
              }),
            ],
          }),

          jsx.jsxs('div', {
            className: open ? '' : 'ghapi-hidden',
            style: { display: 'flex', flexDirection: 'column', gap: '10px' },
            children: [
              jsx.jsx('p', {
                className: 'ghapi-note',
                children: '插件能力依赖两项：GitHub 凭据（token）与 gh 可执行文件。凭据缺失时 REST 工具不可用；gh 缺失时仅 CLI 类工具不可用。',
              }),

              jsx.jsxs('div', {
                className: 'ghapi-row',
                style: { flexDirection: 'column', alignItems: 'stretch', gap: '6px' },
                children: [
                  jsx.jsx('span', { className: 'ghapi-key', children: '实时状态' }),
                  jsx.jsx('p', {
                    className: 'ghapi-note',
                    children: "在对话里让 DSHA 调用 github_auth_status，可返回真实登录名与 gh 路径。详情页为静态界面，不读取运行时进程信息。",
                  }),
                  jsx.jsxs('div', {
                    className: 'ghapi-actions',
                    children: [
                      jsx.jsx('button', {
                        type: 'button',
                        className: 'ghapi-btn primary',
                        onClick: () => copy('调用 github_auth_status', 'ask'),
                        children: copied === 'ask' ? '已复制提示语' : '复制调用提示',
                      }),
                    ],
                  }),
                ],
              }),

              jsx.jsx('span', { className: 'ghapi-key', children: '登录入口' }),
              jsx.jsxs('ol', {
                className: 'ghapi-steps',
                children: [
                  jsx.jsx('li', { children: '在运行 DSHA 的机器上打开终端' }),
                  jsx.jsx('li', { children: '执行下方命令，按提示在浏览器完成授权' }),
                  jsx.jsx('li', { children: '重启 DSHA 后生效' }),
                ],
              }),

              jsx.jsx(CommandRow, {
                cmd: 'gh auth login',
                hint: '推荐方式；无需手动配置 token',
                id: 'login',
                copyState: copied,
                onCopy: copy,
              }),
              jsx.jsx(CommandRow, {
                cmd: 'gh auth status',
                hint: '确认登录状态',
                id: 'status',
                copyState: copied,
                onCopy: copy,
              }),

              jsx.jsx('p', {
                className: 'ghapi-note',
                children: '没有 gh 也可以：用环境变量提供 token。',
              }),
              jsx.jsx(CommandRow, {
                cmd: "setx GITHUB_TOKEN \"ghp_你的token\"",
                hint: 'Windows；macOS/Linux 用 export GITHUB_TOKEN=...',
                id: 'tok-win',
                copyState: copied,
                onCopy: copy,
              }),

              jsx.jsxs('div', {
                className: 'ghapi-row',
                style: { flexDirection: 'column', alignItems: 'stretch', gap: '4px' },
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
              }),

              jsx.jsxs('div', {
                className: 'ghapi-row',
                style: { borderTop: '.5px solid var(--dsw-alias-border-l3)', paddingTop: '8px' },
                children: [
                  jsx.jsx('span', { className: 'ghapi-key', children: '安全' }),
                  jsx.jsx('span', {
                    className: 'ghapi-val',
                    children: 'token 仅内存缓存 60 秒，不写盘、不出现在工具输出；gh 子命令走白名单且禁止 auth token 等泄密操作。',
                  }),
                ],
              }),

              jsx.jsx('p', {
                className: 'ghapi-note',
                children: '以上命令与说明均为本机执行，DSHA 不会代你保存凭据。',
              }),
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
