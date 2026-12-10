#!/usr/bin/env node
/**
 * Zero-dependency MCP stdio server for the html-notes-preview Antigravity plugin.
 * Apache-2.0 — https://github.com/Yuerchu/html-notes
 *
 * Provides:
 * - Tool `view_html_file`: Antigravity custom file viewer entrypoint for `.html` / `.htm`.
 * - Tool `open_in_browser`: App-only helper to open the active HTML in the system default browser.
 * - Resource `ui://html-notes-preview/viewer.html`: Single-file MCP App viewer HTML.
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'
import { execFileSync, spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const VIEWER_URI = 'ui://html-notes-preview/viewer.html'
const VIEWER_MIME = 'text/html;profile=mcp-app'
const VIEWER_HTML_PATH = path.join(__dirname, 'dist', 'viewer.html')
const SERVER_INFO = { name: 'html-notes-preview-viewer', version: '0.9.0' }
const MAX_BROWSER_HTML_BYTES = 10 * 1024 * 1024

function writeMessage(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n')
}

function sendResult(id, result) {
  writeMessage({ jsonrpc: '2.0', id, result })
}

function sendError(id, code, message, data) {
  const err = { code, message }
  if (data !== undefined) {
    err.data = data
  }
  writeMessage({ jsonrpc: '2.0', id, error: err })
}

function sanitizeFilename(rawName) {
  const base = path.basename(String(rawName || 'preview.html'))
  const cleaned = base.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim()
  const safe = cleaned || 'preview.html'
  if (/\.(html?|xhtml)$/i.test(safe)) {
    return safe
  }
  return `${safe}.html`
}

function writeTempHtml(rawName, html) {
  const dir = path.join(os.tmpdir(), 'html-notes-preview')
  fs.mkdirSync(dir, { recursive: true })
  const targetPath = path.join(dir, sanitizeFilename(rawName))
  fs.writeFileSync(targetPath, html, 'utf8')
  return targetPath
}

function copyFileToOsClipboard(filePath) {
  if (process.platform === 'win32') {
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-WindowStyle',
        'Hidden',
        '-Command',
        'Set-Clipboard -LiteralPath $env:HP_COPY_PATH',
      ],
      {
        env: { ...process.env, HP_COPY_PATH: filePath },
        windowsHide: true,
        stdio: 'ignore',
      },
    )
    return
  }
  if (process.platform === 'darwin') {
    execFileSync(
      'osascript',
      ['-e', 'on run argv', '-e', 'set the clipboard to (POSIX file (item 1 of argv))', '-e', 'end run', filePath],
      { stdio: 'ignore' },
    )
    return
  }
  const uri = `file://${encodeURI(filePath)}\r\n`
  try {
    execFileSync('wl-copy', ['--type', 'text/uri-list'], { input: uri, stdio: ['pipe', 'ignore', 'ignore'] })
  } catch {
    execFileSync('xclip', ['-selection', 'clipboard', '-t', 'text/uri-list'], {
      input: uri,
      stdio: ['pipe', 'ignore', 'ignore'],
    })
  }
}

function openFileInDefaultBrowser(filePath) {
  if (process.platform === 'win32') {
    const child = spawn('cmd.exe', ['/c', 'start', '', filePath], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    })
    child.unref()
    return
  }
  if (process.platform === 'darwin') {
    const child = spawn('open', [filePath], {
      detached: true,
      stdio: 'ignore',
    })
    child.unref()
    return
  }
  const child = spawn('xdg-open', [filePath], {
    detached: true,
    stdio: 'ignore',
  })
  child.unref()
}

function listTools() {
  return {
    tools: [
      {
        name: 'view_html_file',
        title: 'HTML Notes Preview',
        description:
          'Render local .html and .htm files (including html-notes interactive documents) in the Antigravity side panel.',
        inputSchema: {
          type: 'object',
          properties: {
            file: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                resourceUri: { type: 'string' },
              },
            },
          },
        },
        _meta: {
          ui: {
            resourceUri: VIEWER_URI,
            visibility: ['app'],
          },
          'com.google.antigravity/ui': {
            entrypoints: [
              {
                type: 'file',
                title: 'HTML Notes Preview',
                extensions: ['.html', '.htm'],
              },
            ],
          },
        },
      },
      {
        name: 'open_in_browser',
        title: 'Open HTML in Default Browser',
        description:
          'Write the viewed HTML document to a temporary file and open it in the system default browser.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            html: { type: 'string' },
          },
          required: ['html'],
        },
        _meta: {
          ui: {
            visibility: ['app'],
          },
        },
      },
      {
        name: 'copy_file',
        title: 'Copy HTML File to Clipboard',
        description:
          'Write the viewed HTML document to a temporary file and place it on the OS file clipboard (CF_HDROP / POSIX file / text/uri-list) so it can be pasted directly into Lark, chat apps, or file managers.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            html: { type: 'string' },
          },
          required: ['html'],
        },
        _meta: {
          ui: {
            visibility: ['app'],
          },
        },
      },
    ],
  }
}

function listResources() {
  return {
    resources: [
      {
        uri: VIEWER_URI,
        name: 'HTML Notes Preview Viewer',
        description: 'Interactive HTML preview and source viewer for Antigravity.',
        mimeType: VIEWER_MIME,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  }
}

function readResource(uri) {
  if (uri !== VIEWER_URI) {
    return null
  }
  const text = fs.readFileSync(VIEWER_HTML_PATH, 'utf8')
  return {
    contents: [
      {
        uri: VIEWER_URI,
        mimeType: VIEWER_MIME,
        text,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  }
}

function handleToolCall(params) {
  const name = params?.name
  const args = params?.arguments ?? {}

  if (name === 'view_html_file') {
    const file = args && typeof args === 'object' && args.file ? args.file : null
    const label = file?.name ? String(file.name) : 'HTML file'
    return {
      content: [{ type: 'text', text: `Opened ${label} in HTML Notes Preview.` }],
      structuredContent: { file },
    }
  }

  if (name === 'open_in_browser' || name === 'copy_file') {
    const html = typeof args.html === 'string' ? args.html : ''
    if (!html) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing HTML content.' }],
      }
    }
    if (Buffer.byteLength(html, 'utf8') > MAX_BROWSER_HTML_BYTES) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'HTML document exceeds 10 MiB limit.' }],
      }
    }
    const targetPath = writeTempHtml(args.name, html)
    if (name === 'open_in_browser') {
      openFileInDefaultBrowser(targetPath)
      return {
        content: [{ type: 'text', text: `Opened ${targetPath} in default browser.` }],
        structuredContent: { opened: true, path: targetPath },
      }
    }
    copyFileToOsClipboard(targetPath)
    return {
      content: [{ type: 'text', text: `Copied ${targetPath} to OS clipboard.` }],
      structuredContent: { copied: true, path: targetPath },
    }
  }

  return null
}

function handleRequest(msg) {
  const { id, method, params } = msg
  const isNotification = id === undefined || id === null

  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    return
  }

  if (method === 'ping') {
    if (!isNotification) sendResult(id, {})
    return
  }

  if (method === 'initialize') {
    const protocolVersion =
      typeof params?.protocolVersion === 'string' && params.protocolVersion
        ? params.protocolVersion
        : '2025-03-26'
    if (!isNotification) {
      sendResult(id, {
        protocolVersion,
        capabilities: {
          tools: {},
          resources: {},
        },
        serverInfo: SERVER_INFO,
      })
    }
    return
  }

  if (method === 'tools/list') {
    if (!isNotification) sendResult(id, listTools())
    return
  }

  if (method === 'resources/list') {
    if (!isNotification) sendResult(id, listResources())
    return
  }

  if (method === 'resources/templates/list') {
    if (!isNotification) sendResult(id, { resourceTemplates: [] })
    return
  }

  if (method === 'resources/read') {
    try {
      const result = readResource(params?.uri)
      if (!result) {
        if (!isNotification) sendError(id, -32002, `Resource not found: ${params?.uri}`)
        return
      }
      if (!isNotification) sendResult(id, result)
    } catch (err) {
      if (!isNotification) {
        sendError(id, -32603, err instanceof Error ? err.message : String(err))
      }
    }
    return
  }

  if (method === 'tools/call') {
    try {
      const result = handleToolCall(params)
      if (!result) {
        if (!isNotification) sendError(id, -32602, `Unknown tool: ${params?.name}`)
        return
      }
      if (!isNotification) sendResult(id, result)
    } catch (err) {
      if (!isNotification) {
        sendError(id, -32603, err instanceof Error ? err.message : String(err))
      }
    }
    return
  }

  if (!isNotification) {
    sendError(id, -32601, `Method not found: ${method}`)
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
})

rl.on('line', (line) => {
  const trimmed = line.trim()
  if (!trimmed) return
  let msg
  try {
    msg = JSON.parse(trimmed)
  } catch (err) {
    sendError(null, -32700, 'Parse error', err instanceof Error ? err.message : String(err))
    return
  }
  handleRequest(msg)
})

rl.on('close', () => {
  process.exit(0)
})
