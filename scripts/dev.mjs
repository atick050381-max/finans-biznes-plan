import { spawn } from 'node:child_process'
import process from 'node:process'

const isWin = process.platform === 'win32'
const npmCmd = isWin ? 'npm.cmd' : 'npm'

const server = spawn(process.execPath, ['server/index.js'], {
  stdio: 'inherit',
  env: { ...process.env },
})

const client = spawn(npmCmd, ['run', 'dev:client'], {
  stdio: 'inherit',
  shell: isWin,
  env: { ...process.env },
})

function shutdown(signal) {
  if (!server.killed) server.kill(signal)
  if (!client.killed) client.kill(signal)
  process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

server.on('exit', (code) => {
  if (code && code !== 0) {
    client.kill()
    process.exit(code)
  }
})
