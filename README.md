# Import Quality Gate

一个面向运营后台和 AI 知识库导入场景的 **Node.js + React** 数据导入质量门禁。项目把“上传成功但脏数据已入库”的问题前移到预检、隔离、队列和报告阶段。

## 解决的复杂问题

- **字段契约与规范化**：统一清理姓名、邮箱大小写并在提交前校验必填和格式。
- **重复与异常数据隔离**：同批次重复记录和不合法记录不再静默丢失，而是保留行号、原始数据与原因。
- **可靠提交**：`Idempotency-Key` 保证前端重试不创建重复导入任务。
- **受控异步执行**：最多 2 个 worker 并发；模拟上游抖动时执行有上限的重试，并把每次尝试记录在任务事件中。
- **可观测前端**：React 控制台轮询任务状态，清楚呈现预检结果、隔离数、尝试次数和最新事件。

## 技术栈与启动

Node.js 20（REST API / 内存队列）、React、Vite、Node Test Runner、GitHub Actions。

```bash
npm test
npm run dev:api
npm run install:web
npm run dev:web
```

前端地址为 `http://localhost:5173`，API 默认运行在 `http://localhost:3002`。测试覆盖规范化、异常隔离与幂等任务重放。

## 生产演进

演示版的内存队列用于清晰展示核心机制。生产环境可改用 PostgreSQL + Redis/BullMQ：用唯一索引持久化请求键，用死信队列处理重试耗尽的任务，并将隔离区落库供运营修复后重放。
