import { Worker } from 'node:worker_threads'

export class Runner {
  queue = []
  active = null
  ready = false

  constructor() {
    this.start()
  }

  start() {
    const worker = new Worker(new URL('./sandbox.js', import.meta.url))
    this.worker = worker
    worker.on('error', error => console.error('Sandbox:', error.message))
    worker.on('exit', () => {
      if (worker !== this.worker) return
      this.ready = false
      if (this.active) this.finish(this.active.jobs.map(() => ({ error: '策略执行超时或沙盒重启' })))
      this.start()
    })
    worker.on('message', result => {
      if (result === 'ready') {
        this.ready = true
        this.pump()
      } else {
        this.finish(result)
      }
    })
  }

  run(jobs) {
    if (this.queue.length > 32) return Promise.reject(new Error('服务器繁忙，请稍候再试'))
    return new Promise(resolve => {
      this.queue.push({ jobs, resolve })
      this.pump()
    })
  }

  finish(results) {
    clearTimeout(this.timer)
    this.active.resolve(results)
    this.active = null
    this.pump()
  }

  pump() {
    if (!this.ready || this.active || !this.queue.length) return
    this.active = this.queue.shift()
    this.timer = setTimeout(() => this.worker.terminate(), 200 + 15 * this.active.jobs.length)
    this.worker.postMessage(this.active.jobs)
  }
}
