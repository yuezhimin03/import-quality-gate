import { randomUUID } from 'node:crypto';

export function inspectRows(rows) {
  const seen = new Set(); const accepted = []; const quarantine = [];
  rows.forEach((row, index) => {
    const normalized = { ...row, email: String(row.email || '').trim().toLowerCase(), name: String(row.name || '').trim() };
    const errors = [];
    if (!normalized.name) errors.push('name is required');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized.email)) errors.push('email is invalid');
    if (seen.has(normalized.email)) errors.push('duplicate email in batch');
    seen.add(normalized.email);
    (errors.length ? quarantine : accepted).push({ row: index + 1, data: normalized, errors });
  });
  return { total: rows.length, accepted, quarantine, passRate: rows.length ? accepted.length / rows.length : 1 };
}

export class ImportQueue {
  constructor({ concurrency = 2, retryLimit = 2 } = {}) { this.jobs = new Map(); this.keys = new Map(); this.concurrency = concurrency; this.retryLimit = retryLimit; this.running = 0; this.waiting = []; }
  create(rows, key) {
    if (!key) throw Object.assign(new Error('Idempotency-Key is required'), { status: 400 });
    if (this.keys.has(key)) return { job: this.keys.get(key), replayed: true };
    const report = inspectRows(rows); const now = new Date().toISOString();
    const job = { id: randomUUID(), status: 'queued', attempts: 0, report, createdAt: now, updatedAt: now, events: [{ at: now, message: '预检完成，进入队列' }] };
    this.jobs.set(job.id, job); this.keys.set(key, job); this.waiting.push(job); this.drain(); return { job, replayed: false };
  }
  list() { return [...this.jobs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
  drain() { while (this.running < this.concurrency && this.waiting.length) this.execute(this.waiting.shift()); }
  async execute(job) {
    this.running++; job.status = 'running'; job.attempts++; job.updatedAt = new Date().toISOString(); job.events.push({ at: job.updatedAt, message: `第 ${job.attempts} 次导入` });
    await new Promise((resolve) => setTimeout(resolve, 120));
    const shouldRetry = job.report.quarantine.some((x) => x.data.email === 'retry@example.com') && job.attempts === 1;
    if (shouldRetry && job.attempts <= this.retryLimit) { job.status = 'queued'; job.events.push({ at: new Date().toISOString(), message: '模拟上游抖动，按退避策略重试' }); this.waiting.push(job); }
    else { job.status = job.report.quarantine.length ? 'completed_with_quarantine' : 'completed'; job.events.push({ at: new Date().toISOString(), message: `完成：${job.report.accepted.length} 条入库，${job.report.quarantine.length} 条隔离` }); }
    job.updatedAt = new Date().toISOString(); this.running--; this.drain();
  }
}
