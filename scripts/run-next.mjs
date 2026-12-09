import { spawn } from 'node:child_process'

const command = process.argv[2]
const args = process.argv.slice(3)

if (command !== 'dev' && command !== 'start') {
  throw new Error('Usage: node scripts/run-next.mjs <dev|start>')
}

if (command === 'dev' || command === 'start') {
  args.unshift(
    '--port',
    process.env.PORT || '3000',
    '--hostname',
    process.env.FIGMA_DEV_SERVER_HOST || '0.0.0.0',
  )
}

const windows = process.platform === 'win32'
const next = spawn(windows ? 'next.cmd' : 'next', [command, ...args], {
  env: {
    ...process.env,
    NODE_OPTIONS: [process.env.NODE_OPTIONS, '--no-deprecation'].filter(Boolean).join(' '),
  },
  shell: windows,
  stdio: 'inherit',
})

next.on('error', (error) => {
  console.error('Unable to start Next.js:', error.message)
  process.exitCode = 1
})

next.on('close', (code) => {
  process.exitCode = code ?? 1
})
