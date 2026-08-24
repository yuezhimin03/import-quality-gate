import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
const api = 'http://localhost:3002';
const sample = [{ name: '张三', email: 'zhang@example.com' }, { name: '', email: 'invalid' }, { name: '李四', email: 'ZHANG@example.com' }];
function App() {
  const [rows, setRows] = useState(JSON.stringify(sample, null, 2)); const [preview, setPreview] = useState(null); const [jobs, setJobs] = useState([]); const [message, setMessage] = useState('');
  const parsed = () => JSON.parse(rows);
  const load = () => fetch(`${api}/api/jobs`).then((r) => r.json()).then((x) => setJobs(x.items));
  useEffect(() => { load(); const id = setInterval(load, 800); return () => clearInterval(id); }, []);
  async function run(path) { try { const r = await fetch(`${api}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(path.endsWith('imports') ? { 'Idempotency-Key': crypto.randomUUID() } : {}) }, body: JSON.stringify({ rows: parsed() }) }); const data = await r.json(); if (path.endsWith('preview')) setPreview(data); else { setMessage(`已提交任务 ${data.job.id.slice(0, 8)}`); load(); } } catch { setMessage('JSON 格式错误'); } }
  return <main><header><span>Import Quality Gate</span><small>预检 · 隔离区 · 幂等队列 · 重试可观测</small></header><section className="grid"><div><h2>导入样本</h2><textarea value={rows} onChange={(e) => setRows(e.target.value)} /><div className="actions"><button onClick={() => run('/api/imports/preview')}>预检</button><button onClick={() => run('/api/imports')}>提交导入</button></div><p>{message}</p>{preview && <aside><b>预检结果</b><br/>通过 {preview.accepted.length}/{preview.total} · 隔离 {preview.quarantine.length}<ul>{preview.quarantine.map((x) => <li key={x.row}>第 {x.row} 行：{x.errors.join('；')}</li>)}</ul></aside>}</div><div><h2>任务队列</h2>{jobs.map((j) => <article key={j.id}><b>{j.status}</b><span>尝试 {j.attempts} 次 · 通过 {j.report.accepted.length} 条 · 隔离 {j.report.quarantine.length} 条</span><small>{j.events.at(-1)?.message}</small></article>)}</div></section></main>;
}
createRoot(document.getElementById('root')).render(<App />);
