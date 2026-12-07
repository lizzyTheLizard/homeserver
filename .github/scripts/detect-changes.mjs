import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const SERVICES = ['web', 'wichteln', 'backup', 'dev-machine']
export const TARGETS = [...SERVICES, 'infrastructure']

const SHARED_WORKSPACE_FILES = new Set(['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', '.nvmrc', '.oxlintrc.json', '.oxfmtrc.json'])
const PIPELINE_FOLDERS = ['.github/workflows/', '.github/actions/', '.github/scripts/']

export function detectChanges(paths) {
  const normalized = paths.map(raw => String(raw).replace(/^\.\//, ''))
  if (normalized.some(isPipelinePath)) return everything(true)

  const changed = everything(false)
  for (const path of normalized) markChanged(changed, path)
  return changed
}

export function everything(value) {
  return Object.fromEntries(TARGETS.map(target => [target, value]))
}

function isPipelinePath(path) {
  return PIPELINE_FOLDERS.some(folder => path.startsWith(folder))
}

function markChanged(changed, path) {
  if (SHARED_WORKSPACE_FILES.has(path)) {
    for (const service of SERVICES) changed[service] = true
    return
  }

  if (path.startsWith('infrastructure/')) {
    changed.infrastructure = true
    return
  }

  const [root, service] = path.split('/')
  if (root === 'services' && SERVICES.includes(service)) changed[service] = true
}

function main() {
  const changed = resolveFromEvent(process.env)

  for (const target of TARGETS) console.log(`detect-changes: ${target}=${changed[target]}`)

  if (process.env.GITHUB_OUTPUT) {
    const lines = TARGETS.map(target => `${target}=${changed[target]}`)
    appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`)
  }
}

function resolveFromEvent(env) {
  const event = env.GITHUB_EVENT_NAME

  if (event === 'pull_request') {
    if (!env.BASE_REF) throw new Error('detect-changes: BASE_REF is required for a pull request')

    return detectChanges(changedPaths(`${env.BASE_REF}...HEAD`))
  }

  console.log(`detect-changes: event '${event}' reports everything as changed, only pull requests are compared`)
  return everything(true)
}

function changedPaths(range) {
  const output = execFileSync('git', ['diff', '--name-only', range], { encoding: 'utf8' })
  return output.split('\n').filter(Boolean)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
