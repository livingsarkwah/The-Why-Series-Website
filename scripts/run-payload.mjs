import { spawn } from 'node:child_process'

const args = process.argv.slice(2)
const windows = process.platform === 'win32'
const payload = spawn(windows ? 'payload.cmd' : 'payload', args, {
  env: {
    ...process.env,
    NODE_OPTIONS: [process.env.NODE_OPTIONS, '--no-deprecation'].filter(Boolean).join(' '),
  },
  shell: windows,
  stdio: 'inherit',
})

payload.on('error', (error) => {
  console.error('Unable to start Payload:', error.message)
  process.exitCode = 1
})

payload.on('close', (code) => {
  process.exitCode = code ?? 1
})
