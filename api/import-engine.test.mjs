import test from 'node:test';
import assert from 'node:assert/strict';
import { ImportQueue, inspectRows } from './import-engine.mjs';

test('preview normalizes input and quarantines invalid or duplicate records', () => {
  const report = inspectRows([{ name: ' A ', email: 'A@EXAMPLE.COM' }, { name: '', email: 'bad' }, { name: 'B', email: 'a@example.com' }]);
  assert.equal(report.accepted.length, 1); assert.equal(report.accepted[0].data.email, 'a@example.com'); assert.equal(report.quarantine.length, 2);
});
test('same idempotency key replays the same queued job', () => {
  const queue = new ImportQueue({ concurrency: 0 }); const first = queue.create([{ name: 'A', email: 'a@example.com' }], 'import-1'); const second = queue.create([{ name: 'B', email: 'b@example.com' }], 'import-1');
  assert.equal(second.replayed, true); assert.equal(second.job.id, first.job.id); assert.equal(queue.list().length, 1);
});
