import { parentPort } from 'node:worker_threads'
import { getQuickJS } from 'quickjs-emscripten'

const engine = await getQuickJS()
const helpers = `
"use strict";
const gather = resource => ({ action: "gather", resource })
const attack = (target = "enemy") => ({ action: "attack", target })
const move = (x,z) => ({ action: "move", x, z })
const patrol = () => ({ action: "patrol" })
const heal = () => ({ action: "heal" })
const idle = () => ({ action: "idle" })
`

function evaluate(code, state) {
  const start = performance.now()
  const context = engine.newContext()
  let interrupts = 0
  try {
    context.runtime.setMemoryLimit(2 * 1024 * 1024)
    context.runtime.setMaxStackSize(128 * 1024)
    context.runtime.setInterruptHandler(() => ++interrupts > 28 || performance.now() - start > 15)
    const program = helpers + '\n' + code + '\n;JSON.stringify(tick(' + JSON.stringify(state) + '))'
    const result = context.evalCode(program, 'strategy.js', { type: 'global' })
    if (result.error) {
      const error = result.error.consume(handle => context.dump(handle))
      throw new Error(error?.message || '策略运行异常')
    }
    const output = result.value.consume(handle => context.typeof(handle) === 'string' ? context.getString(handle) : '')
    if (!output || output.length > 256) throw new Error('请让 tick 返回一个动作')
    const { action, resource, target, x, z } = JSON.parse(output) ?? {}
    if (action === 'gather' && ['wood','gold','gem'].includes(resource)) return { action, resource }
    if (action === 'attack') return { action, target: target === 'rival' ? 'rival' : 'enemy' }
    if (action === 'move' && [x,z].every(value => Number.isFinite(value) && Math.abs(value) <= 1e9)) return { action, x, z }
    if (['patrol','heal','idle'].includes(action)) return { action }
    throw new Error('未知的动作或参数，请查看脚本规则')
  } finally {
    context.dispose()
  }
}

parentPort.on('message', jobs => {
  const results = jobs.map(({ code, state }) => {
    try {
      return evaluate(code, state)
    } catch (error) {
      const message = String(error?.message || error).slice(0, 120)
      return { error: message.includes('interrupted') ? '策略超过单次计算预算' : message }
    }
  })
  parentPort.postMessage(results)
})
parentPort.postMessage('ready')
