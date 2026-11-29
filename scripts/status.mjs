#!/usr/bin/env node
/** 检查插件依赖状态。用法：node scripts/status.mjs */
import { ghBinaryStatus, tokenStatus, callGitHub } from '../lib/index.js'

const gh = ghBinaryStatus()
const tok = await tokenStatus()

console.log('\n  GitHub API 插件 · 状态检查')
console.log('  ' + '─'.repeat(46) + '\n')
console.log('  平台          ' + gh.platform + ' / ' + gh.arch)
console.log('  gh 可执行文件  ' + (gh.found ? gh.path : '未找到'))
console.log('  凭据          ' + (tok.available ? '已配置' : '未配置') + '\n')

if (!gh.found) {
  console.log('  ⚠ gh 未找到：gh_cli 系列不可用（github_* 仍可用）')
  console.log('    Windows: winget install --id GitHub.cli')
  console.log('    macOS:   brew install gh\n')
}

if (!tok.available) {
  console.log('  ✗ 未登录：github_* 工具会报 NO_TOKEN\n')
  console.log('    登录方式一（推荐）：gh auth login\n')
  console.log('    登录方式二（用 token）：')
  console.log("      Windows:  [Environment]::SetEnvironmentVariable('GITHUB_TOKEN','ghp_xxx','User')")
  console.log('      macOS/Linux:  export GITHUB_TOKEN=ghp_xxx\n')
  process.exit(1)
}

try {
  const { data } = await callGitHub({ path: '/user' })
  console.log('  ✓ 已登录：' + data.login + (data.name ? '（' + data.name + '）' : ''))
  console.log('    公开仓库 ' + data.public_repos + ' 个\n')
  console.log('  一切就绪，16 个工具可用。\n')
} catch (err) {
  console.log('  ✗ 凭据存在但调用失败：' + err.message)
  console.log('    可能 token 过期，请重新 gh auth login\n')
  process.exit(1)
}
