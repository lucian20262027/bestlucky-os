import { DEFAULT_HERO_STYLE, DEFAULT_MODULE_STYLE, DEFAULT_SUBSECTION_STYLE } from './typography';
import { CourseSyllabus } from './types';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatInline(s: string): string {
  let out = escapeHtml(s);
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:#6E32F5;text-decoration:underline;font-weight:600;">$1</a>'
  );
  out = out.replace(
    /`([^`]+)`/g,
    '<code style="background:#F3F4F6;padding:1px 5px;border-radius:4px;font-size:12.5px;color:#4C1D95;">$1</code>'
  );
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

function mdToRichHtml(md: string): string {
  const lines = md.split('\n');
  const out: string[] = [
    '<div style="background:#FFFFFF;border:1px solid #E5E7EB;border-radius:14px;padding:20px 22px;">',
  ];
  let i = 0;
  const n = lines.length;

  while (i < n) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < n && !lines[i].trim().startsWith('```')) {
        codeLines.push(escapeHtml(lines[i]));
        i += 1;
      }
      i += 1;
      out.push(
        `<pre style="background:#0F172A;color:#E2E8F0;padding:12px 14px;border-radius:8px;overflow-x:auto;font-size:12.5px;line-height:1.55;margin:10px 0;"><code>${codeLines.join('\n')}</code></pre>`
      );
      continue;
    }

    if (trimmed.startsWith('|') && i + 1 < n && /^\|[\s\-:|]+\|/.test(lines[i + 1].trim())) {
      const headers = trimmed
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < n && lines[i].trim().startsWith('|')) {
        rows.push(
          lines[i]
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => c.trim())
        );
        i += 1;
      }
      const thHtml = headers
        .map(
          (h) =>
            `<th style="border:1px solid #E5E7EB;padding:7px 9px;text-align:left;background:#F8F6FF;font-weight:700;color:#111118;">${formatInline(h)}</th>`
        )
        .join('');
      const trHtml = rows
        .map(
          (r) =>
            `<tr>${r
              .map(
                (c) =>
                  `<td style="border:1px solid #E5E7EB;padding:7px 9px;text-align:left;color:#1F2430;">${formatInline(c)}</td>`
              )
              .join('')}</tr>`
        )
        .join('');
      out.push(
        `<div style="overflow-x:auto;margin:10px 0;"><table style="width:100%;border-collapse:collapse;font-size:13px;"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table></div>`
      );
      continue;
    }

    if (trimmed === '---') {
      out.push('<hr style="margin:18px 0;border:none;border-top:1px solid #E5E7EB;" />');
      i += 1;
      continue;
    }

    if (trimmed.startsWith('#### ')) {
      out.push(
        `<h4 style="margin:14px 0 6px;font-size:15px;font-weight:700;color:#111827;">${formatInline(trimmed.slice(5))}</h4>`
      );
      i += 1;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      out.push(
        `<h3 style="margin:16px 0 8px;font-size:16.5px;font-weight:700;color:#111827;">${formatInline(trimmed.slice(4))}</h3>`
      );
      i += 1;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      out.push(
        `<h2 style="margin:18px 0 8px;font-size:18px;font-weight:700;color:#111827;">${formatInline(trimmed.slice(3))}</h2>`
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const bq: string[] = [];
      while (i < n && lines[i].trim().startsWith('> ')) {
        bq.push(formatInline(lines[i].trim().slice(2)));
        i += 1;
      }
      out.push(
        `<blockquote style="margin:10px 0;padding:10px 14px;border-left:3.5px solid #6E32F5;background:#F8F6FF;border-radius:0 8px 8px 0;color:#1F2430;line-height:1.65;">${bq.join('<br/>')}</blockquote>`
      );
      continue;
    }

    if (/^[-*] /.test(trimmed)) {
      const items: string[] = [];
      while (i < n && /^[-*] /.test(lines[i].trim())) {
        items.push(`<li style="margin:4px 0;">${formatInline(lines[i].trim().slice(2))}</li>`);
        i += 1;
      }
      out.push(
        `<ul style="margin:8px 0;padding-left:20px;list-style:disc;line-height:1.65;">${items.join('')}</ul>`
      );
      continue;
    }

    if (/^\d+\. /.test(trimmed)) {
      const startMatch = trimmed.match(/^(\d+)\. /);
      const startNum = startMatch ? Number(startMatch[1]) : 1;
      const items: string[] = [];
      while (i < n && /^\d+\. /.test(lines[i].trim())) {
        items.push(
          `<li style="margin:4px 0;">${formatInline(lines[i].trim().replace(/^\d+\. /, ''))}</li>`
        );
        i += 1;
      }
      const startAttr = startNum > 1 ? ` start="${startNum}"` : '';
      out.push(
        `<ol${startAttr} style="margin:8px 0;padding-left:22px;list-style:decimal;line-height:1.65;">${items.join('')}</ol>`
      );
      continue;
    }

    out.push(`<p style="margin:7px 0;line-height:1.7;color:#1F2430;">${formatInline(trimmed)}</p>`);
    i += 1;
  }

  out.push('</div>');
  return out.join('\n');
}

function makeSprintLesson(id: string, title: string, summary: string, md: string) {
  return {
    id,
    title,
    kind: 'lesson' as const,
    summary,
    content: md,
    contentHtml: mdToRichHtml(md),
    completed: false,
    published: true,
  };
}

export const PYTHON_SQL_7DAY_COURSE: CourseSyllabus = {
  role: 'python-sql-7day',
  editionBadge: '14-DAY SPRINT',
  heroTitle: '14天 Python & SQL 零基础 FDPM / FDE 实战营',
  heroTitleStyle: DEFAULT_HERO_STYLE,
  heroSubtitle:
    '每天仅需 2 小时（Python 60m + SQL 40m + 英文复盘 20m），在职可持续！复用本地 fde-7day-sprint 沙盒，融合 Bomie 业务映射、Debug 缓冲日、logging/HTTP 状态码/幂等性/JSON Schema/Eval Harness 与 GitHub 作品集产出。',
  highlights: [
    '每天 2 小时黄金节奏：60m Python + 40m SQL + 20m 英文复盘，每课配“时间不够降级预案”',
    '精准定位：优先打穿 FDPM 编码/排查/Eval 面试；FDE 工程化作为高阶延伸',
    '每天深度绑定 Bomie 真实场景（商户 JSON 清洗、Ghost 客户对账、预检 API 重试、Eval 回归）',
    '补全生产盲区：Traceback 调试、logging、429 vs 400/401 重试边界、幂等性、JSON Schema 与 GitHub 作品集',
  ],
  modules: [
    {
      id: 'pysql-mod-0',
      title: '模块一：Day 0 前置准备 + FDE 高频代码与术语速查',
      description: '开营前 1 小时配好零阻力环境，掌握定位话术与高频 20% 核心代码/术语。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'pysql-sub-0',
          title: '前置启动与随身速查卡',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            makeSprintLesson(
              'pysql-d0-setup',
              '00 · 14天战略定位、前置准备与核心面试定调话术',
              '明确 FDPM 优先定位、每天 2 小时节奏、复用 fde-7day-sprint 本地沙盒，记住必背定位金句。',
              `## 为什么从 7 天升级为 14 天（每天 2 小时）？

> **核心定位**：本训练营面向 **0 基础 PM 背景**，**优先确保 FDPM（Forward Deployed PM）面试编码与数据排查稳过**，同时为冲刺 **FDE** 打下扎实工程底座。我们不培养后端开发，也不刷红黑树/动态规划；我们的目标是：**写防御性脚本、做数据对账排查、搭 Eval Harness、读懂 Traceback 与工程权衡，并用英文流畅做 2 分钟 Code Walkthrough。**

### 每日固定节奏（120 分钟，在职也能坚持）
- **60 min Python 实战**：只写防御性脚本与 Eval 逻辑，复用现有 \`fde-7day-sprint\` 脚手架；
- **40 min SQL 实战**：SQLBolt 基础巩固 + 本地 \`data/fde_practice.db\` 真库查询；
- **20 min 英文复盘（含 PM 业务价值翻译）**：每天花 5 分钟把一个技术点翻译成业务影响（如死信隔离 = 保障系统可用性 Availability；指数退避 = 保护下游供应商限流配额）。

### 🧠 关键联动：本训练与你的 Bomie 双闭环 FDPM 面试故事打通
本 14 天产出的代码能力，**不是孤立刷题**，而是直接对应你打磨好的双闭环 Agent 交付故事：
1. \`eval-harness\` 回归评测套件 → 对应 Sierra Agent 生命周期中的 \`conversation-driven regression-test suite\`；
2. 脏数据清洗、死信隔离、对账脚本 → 对应 \`deployment-path-as-a-product\` 部署流水线内部校验；
3. 幂等键、指数退避+Jitter、HTTP 错误码边界 → 对应 Agent 生产环境可靠性保障。
> **面试串联金句**：*"In my Bomie dual-loop deployment story, the regression-eval suite I built works just like the JSONL eval harness in this project."*

### ⚠️ 简历描述禁令（避免把自己写成后端 SDE）
- ❌ **绝对不要写**：\`Proficient Python backend engineer / Full-stack developer\`
- ✅ **标准简历 / GitHub 英文措辞**：
  *"Built defensive Python & SQL pipelines for LLM-agent workflow validation: including data reconciliation, dead-letter isolation, exponential-backoff API calling, and a JSONL-based eval harness for regression testing of agent prompt changes."*

### 开营前 1 小时前置准备
1. 打开本地沙盒目录：\`/Users/chenxingwang/.gemini/antigravity/scratch/fde-7day-sprint\`
2. 终端验证 Python 与内置 SQLite 真库可运行：
\`\`\`bash
cd /Users/chenxingwang/.gemini/antigravity/scratch/fde-7day-sprint
python3 --version
python3 day01/drill_01_python.py
python3 day07/mock_sql_runner.py
\`\`\`
3. 按需安装 \`requests\`（第 6 天调外部 API 用）：\`pip3 install requests\`
> ⚠️ **脚手架说明**：本训练复用本地沙盒 \`drill_*.py\` 与 \`fde_practice.db\`；即使沙盒文件丢失，也可以直接用本教程每天的代码片段手动重建脚本，完全不影响训练。

### 必背面试定位金句（开场先定调，不卑不亢）
> *"I'm not a full-time backend engineer—I can't write a red-black tree from scratch, but I write defensive Python and SQL scripts for debugging, data reconciliation, and eval harnesses to validate agent behavior and collaborate tightly with engineering teams on customer deployments."*

---

## 📖 保姆级新手总前置（零基础也能一次跑通）

### 一、两套执行模式（根据当天时间自由切换）
| 模式 | 每日耗时 | 适用场景 | 今天做什么 |
|---|---|---|---|
| **标准版** | **2 小时** | 工作日下班后 | 跑通当天核心 Python + 核心 SQL + 念 3 遍英文复盘（跳过 🧪 刻意造错） |
| **完整版** | **3–3.5 小时** | 周末整块时间 / **0 基础强烈推荐** | 逐行手敲完整代码 + 🧪 刻意造错看 Traceback + SQLBolt 闯关 + ✅ 全部打勾 |

### 二、0 基础电脑操作 4 步开局（15 分钟搞定）
1. **打开 Cursor / VS Code** → 左上角 \`File -> Open Folder\` → 选中文件夹：
   \`/Users/chenxingwang/.gemini/antigravity/scratch/fde-7day-sprint\`
2. **打开底部终端**：按快捷键 \`\`Ctrl + \` \`\`（Mac 也可用顶部菜单 \`Terminal -> New Terminal\`）。
3. **验证 Python3（输入后按回车）**：
\`\`\`bash
python3 --version
\`\`\`
   - 看到类似 \`Python 3.11.x\` 或 \`3.12.x\` 即成功！
4. **一键验证沙盒脚本与 SQLite 真库**：
\`\`\`bash
python3 day01/drill_01_python.py
python3 day07/mock_sql_runner.py
\`\`\`
   - 只要不报红字 \`FileNotFoundError\`，说明你的 14 天实战环境 100% 就绪！

### 三、新手保姆级 5 条铁律
1. **优先手敲，不要整段 Ctrl+C/V**：手敲一遍才会记住 \`:\` 冒号和 4 空格缩进。
2. **看见满屏红字报错别慌，只看最后一行**：前面几十行都是调用路径，**最后一行才是真正原因**（例如 \`KeyError: 'status'\`）。
3. **永远先确认终端在根目录**：如果报 \`No such file or directory\`，先执行 \`cd /Users/chenxingwang/.gemini/antigravity/scratch/fde-7day-sprint\`。
4. **做完当天 ✅ Checkpoint 再进入下一天**。
5. **定位边界**：GitHub 作品集是 **Bomie-style 模拟原型**，面试口头必须说明它不是 Bomie 线上生产代码。

### 四、🗺️ 14 天全景可视化路线图
\`\`\`text
Week 1（学会和脏数据打交道）
  Day 1 list/dict + IS NULL  ──▶  Day 2 合法 0 陷阱  ──▶  Day 3 try/except  ──▶  Day 4 死信隔离 + Debug缓冲
       │
       ▼
  Day 5 Set/LEFT JOIN 对账   ──▶  Day 6 API超时/状态码  ──▶  Day 7 退避+Jitter + ROW_NUMBER去重

Week 2（AI 工程化与 FDPM 闭环交付）
  Day 8 logging + LAG/索引   ──▶  Day 9 剥Markdown+幂等  ──▶  Day 10 20题 Eval Harness（+线上QA飞轮）
       │
       ▼
  Day 11 异步队列架构缓冲    ──▶  Day 12 端到端5步串联   ──▶  Day 13 闭卷Mock+GitHub ──▶ Day 14 Walkthrough大考
\`\`\`

### 五、🎬 零基础急救视频与互动沙盒库（卡住直接点开看 10 分钟）
- **Python 字典 (Day 1)**：[Corey Schafer: Python Dictionaries](https://www.youtube.com/watch?v=daefusXCwYo)
- **异常处理 try/except (Day 3)**：[Corey Schafer: Using Try/Except Blocks](https://www.youtube.com/watch?v=NIWwJbo-9_8)
- **JSON 读写与解析 (Day 4)**：[Corey Schafer: Working with JSON Data](https://www.youtube.com/watch?v=9N6a-VLBa2I)
- **Requests 调 API (Day 6)**：[Corey Schafer: Python Requests Tutorial](https://www.youtube.com/watch?v=tb8gHvYlCF8)
- **SQL 零安装闯关 (Day 1–5)**：[SQLBolt 交互式教程](https://sqlbolt.com/) ｜ **商业 SQL 刷题 (Day 10–14)**：[DataLemur](https://datalemur.com/)

### 六、🆘 卡住超过 5 分钟？直接复制这段万能 AI 急救 Prompt
> *"我是 0 基础转 FDPM 的学习者，下面这段代码报了错：[贴入最后 5 行 Traceback]。请不要直接替我重写全部代码，先用大白话告诉我哪一行出了什么问题，再给我一个最小修改提示。"*`
            ),
            makeSprintLesson(
              'pysql-d0-cheatsheet',
              '01 · FDE 高频 Python 8 大代码模板（随身速查）',
              '精选自《Python 代码示例大全》20 章中最核心的 8 段防御性代码。',
              `## FDE / FDPM 随身 8 大代码模板

1. **安全读字典**：\`row.get("customer_id", "unknown")\`（绝不直接 \`row["customer_id"]\`）
2. **读写 JSON / JSONL**：
\`\`\`python
import json
from pathlib import Path
data = json.loads(Path("data/tickets_dirty.json").read_text(encoding="utf-8"))
cases = [json.loads(l) for l in Path("data/eval_set.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]
\`\`\`
3. **\`try/except\` 类型转换兜底**：
\`\`\`python
try:
    latency = int(row.get("latency_ms"))
except (ValueError, TypeError):
    latency = -1
\`\`\`
4. **\`Counter\` & \`set\` 对账**：\`Counter(errors).most_common(3)\`；\`set_a - set_b\` 找缺失项。
5. **\`perf_counter()\` 测延迟**：\`t0 = time.perf_counter(); ...; ms = (time.perf_counter() - t0) * 1000\`
6. **\`requests.Session\` + 超时**：\`resp = session.post(url, json=payload, timeout=10); resp.raise_for_status()\`
7. **\`sqlite3\` 参数化防注入**：\`conn.execute("SELECT * FROM customers WHERE tier = ?", ("enterprise",))\`
8. **\`logging\` 替代 \`print\`**：\`logging.warning("Quarantined bad row: %s", ticket_id)\``
            ),
            makeSprintLesson(
              'pysql-d0-glossary',
              '02 · 面试开口必用：14 个高频 Python 英文术语卡',
              '精选自《Python 术语对照表》，每个词配一句面试官爱听的英文口语。',
              `## 面试高频 Python 英文术语卡

| 英文术语 | 中文 | 英文面试直接套用 |
|---|---|---|
| **dict / mapping** | 字典 | *"I store ticket metadata in a Python dict for O(1) lookup."* |
| **list comprehension** | 列表推导式 | *"I parse JSONL lines cleanly with a list comprehension."* |
| **hashable / immutable** | 可哈希 / 不可变 | *"Set items and dict keys must be immutable/hashable."* |
| **EAFP** | 请求原谅比许可容易 | *"Python favors EAFP—try \`json.loads()\` and catch \`JSONDecodeError\`."* |
| **traceback** | 报错栈 | *"I read the bottom line of the traceback first to pinpoint the root cause."* |
| **context manager (\`with\`)** | 上下文管理器 | *"I wrap DB connections in a \`with\` block so they close safely."* |
| **dead-letter list** | 死信隔离列表 | *"I quarantine malformed rows into a dead-letter list instead of crashing."* |
| **exponential backoff** | 指数退避 | *"I retry transient 429s with exponential backoff, never 400s or 401s."* |
| **idempotency** | 幂等性 | *"Retries and webhooks must be idempotent so we don't double-charge or duplicate tickets."* |

---

## 🚀 进阶实战大全：顶级 AI Lab（OpenAI / Anthropic / Sierra / Palantir）FDE / FDPM / AI PM 技术口语表达库

> **为什么这套表达能瞬间拉高面试官印象分？** 在顶级 AI Lab 面试或客户现场，工程师和招聘官最看重你能不能把**概率性 AI 系统的不确定性**，用精准的工程词汇拆解成**可落地的边界与业务权衡（Trade-offs）**。下面按 6 大实战场景整理，每条都可直接开口！

### 一、数据排障与防崩工程（Data Audit & Defensive Pipelines）
| 高级工程词汇 | 中文含义 | 面试 / 客户现场地道口语 |
|---|---|---|
| **schema drift** | 数据结构漂移 | *"Enterprise CRM exports always have schema drift—so I use \`.get()\` fallbacks and quarantine unexpected payloads."* |
| **poison pill / poison record** | 毒丸记录（单条坏数据） | *"We isolate malformed rows into a dead-letter queue so one poison pill never crashes a 10,000-row batch."* |
| **blast radius** | 故障爆炸半径 | *"Before rolling out to all 22 stores, we cap the blast radius with a 5% canary pilot and a hard kill switch."* |
| **reconciliation** | 数据对账 | *"On Day 1, I run a \`LEFT JOIN ... WHERE IS NULL\` reconciliation to surface silent accounts and orphan records."* |
| **fail-fast vs. graceful degradation** | 快速失败 vs 优雅降级 | *"We fail fast on 400/401 auth errors, but degrade gracefully to a human queue if an LLM call times out."* |

### 二、RAG 与上下文工程（Context Engineering & Retrieval）
| 高级工程词汇 | 中文含义 | 面试 / 客户现场地道口语 |
|---|---|---|
| **context rot / lost in the middle** | 上下文腐烂 / 中间遗忘 | *"Stuffing 50 pages into a prompt invites context rot—attention dilutes, latency spikes, and core rules get ignored."* |
| **progressive disclosure** | 渐进式披露 | *"I treat the context window like scarce L1 cache and load only step-relevant tool schemas via progressive disclosure."* |
| **grounding & attribution** | 事实锚定与溯源 | *"Every customer-facing answer must be grounded in retrieved docs with clickable citations—zero unverified claims."* |
| **hybrid search (BM25 + dense)** | 混合检索（关键词+向量） | *"Pure vector search misses exact SKUs or error codes, so we pair dense embeddings with BM25 lexical matching."* |

### 三、Agent 运行时、Harness 与工具调用（Agent Harness & Tooling）
| 高级工程词汇 | 中文含义 | 面试 / 客户现场地道口语 |
|---|---|---|
| **agent harness** | Agent 运行时安全带 | *"The model is rarely the bottleneck anymore—the agent harness (state, tools, permissions, evals) sets the reliability floor."* |
| **read-path vs. write-path** | 读路径 vs 写路径隔离 | *"I strictly separate read-only Q&A from state-changing write actions—never give an LLM raw write keys on Day 1."* |
| **MCP (Model Context Protocol)** | 模型上下文协议 | *"Wrapping legacy ERP APIs as an MCP server gives our agent a standardized, permission-scoped plug instead of bespoke glue code."* |
| **HITL (Human-in-the-Loop)** | 人工介入审批门 | *"High-stakes writes—like issuing refunds over \$100—always route through a low-friction HITL approval gate."* |

### 四、Eval 评测、回归防护与飞轮（Evals & Quality Flywheel）
| 高级工程词汇 | 中文含义 | 面试 / 客户现场地道口语 |
|---|---|---|
| **evals as AI unit tests** | Eval 是 AI 时代的单元测试 | *"Prompt engineering without evals is flying blind—evals are our CI/CD gate to catch silent regressions before merge."* |
| **sliced golden set** | 分片黄金测试集 | *"An aggregate 85% score hides failures—we slice our golden set by intent, difficulty, and adversarial edge cases."* |
| **judge calibration** | 裁判模型校准 | *"We never trust an LLM-as-a-judge blindly; we calibrate it against 50–100 human SME labels until agreement tops 85%."* |
| **false-refusal rate** | 误拒率 | *"Overly aggressive guardrails spike our false-refusal rate and kill UX—we track safety and helpfulness side by side."* |
| **offline eval ≠ online QA** | 离线评测 ≠ 线上质量 | *"Offline evals only guard against known regressions; we pair them with weekly SME audits of live traffic to feed the flywheel."* |

### 五、延迟、吞吐与成本治理（Latency & Tokenomics）
| 高级工程词汇 | 中文含义 | 面试 / 客户现场地道口语 |
|---|---|---|
| **TTFT (Time to First Token)** | 首字延迟 | *"For live voice or support chat, TTFT is the UX bottleneck—if TTFT spikes past 1.5s, users think the bot is dead."* |
| **model routing / cascading** | 模型路由 / 级联降本 | *"Instead of sending every query to a frontier model, we route simple intents to a fast small model and escalate edge cases."* |
| **prompt caching & Batch API** | 提示词缓存与批处理 | *"For overnight 10M-row backfills, shared prefix caching plus 50%-off Batch APIs cut our token bill by over 60%."* |
| **thundering herd + jitter** | 惊群效应 + 随机抖动 | *"Naive retries cause a thundering herd that re-crashes the API—adding random jitter spreads the retry load safely."* |

### 六、高情商技术沟通万能句式（跟工程师 vs 跟客户/高管）
1. **向资深工程师对齐边界**：*"I'm not prescribing the implementation, I want to lock the contract: what's our failure mode if this upstream API times out?"*
2. **向客户拆解模糊需求**：*"When you say 'we need a secure sandbox,' are we optimizing for tenant data isolation, PII redaction, or blocking outbound network calls?"*
3. **推进可逆决策（Two-way door）**：*"This looks like a two-way door—let's ship a scoped MVP behind a feature flag to 5% of traffic and let telemetry settle the debate."*
4. **突发线上事故双线汇报**：*"To the client: our safety check stopped bad data from corrupting records and we're patching it now. To engineering: here's the exact traceback, failing payload, and line hypothesis."*
5. **万能串联诊断公式（被问 Agent 又慢又乱怎么排查）**：*"I'd triage across five layers in order: **TTFT** for latency, **context rot** for bloated memory, **guardrails** for rogue outputs, **idempotency** for safe tool retries, and **evals** to lock the fix into CI."*`
            ),
          ],
        },
      ],
    },
    {
      id: 'pysql-mod-1',
      title: '模块二｜阶段一（Day 1–Day 7）：基础夯实与数据对账',
      description: '把基础拆半消化，每天 2 小时：list/dict → 脏数据隔离 → try/except → JSONL → LEFT JOIN 对账 → API 状态码 → ROW_NUMBER 去重，含 Day 4 缓冲调试与周末复盘。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'pysql-sub-1',
          title: 'Day 1 – Day 7 每日详细教材',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            makeSprintLesson(
              'pysql-d1',
              'Day 1 · Python list/dict + SQL SELECT/WHERE/IS NULL（2h）',
              '安全读取 JSON，故意制造 KeyError 读懂 Traceback；SQL 过滤与 IS NULL 铁律。',
              `### 🎯 今日目标
能用 \`.get()\` 安全读取字典不崩溃；看懂 \`KeyError\` Traceback；写出基础 SQL 过滤排序（含 \`IS NULL\`）。

### 📝 学习内容（120 分钟）
1. **Python（60m）**：
   - \`list\` 索引、\`append()\`；\`dict\` 的 \`d["key"]\` 与 \`d.get("key", default)\` 对比；
   - **刻意造错练习**：故意写 \`ticket["missing_field"]\` 运行，读懂 Traceback 最底行 \`KeyError: 'missing_field'\`；
   - 完成 \`day01/drill_01_python.py\` 基础统计：
\`\`\`python
intent_counts = {}
open_ids = []
for t in tickets:
    intent = t.get("intent", "unknown")
    intent_counts[intent] = intent_counts.get(intent, 0) + 1
    if t.get("status") == "open":
        open_ids.append(t["id"])
\`\`\`
2. **SQL（40m）**：SQLBolt Lesson 1–3；在 \`day07/mock_sql_runner.py\` 练习：
\`\`\`sql
SELECT ticket_id, customer_id, status
FROM tickets
WHERE customer_id IS NULL
ORDER BY created_at DESC;
\`\`\`
3. **英文复盘（20m）**：
> *"In Python, I always use \`.get(key, default)\` instead of bracket indexing on untrusted payloads, to avoid KeyError crashes from missing fields."*

- **🧩 Bomie 实战英文表达**：*"At Bomie, our 22 SMB merchants—from coffee shops to beauty salons—constantly submit incomplete campaign configs. Using \`.get()\` with safe defaults keeps one merchant's missing optional field from crashing our entire pre-check batch."*
- **🏭 工业级 FDE/FDPM 场景**：*"In enterprise FDE deployments at places like Palantir or Sierra, CRM and ERP payloads suffer from constant schema drift. Defensive \`.get()\` lookups plus \`IS NULL\` SQL checks are how we keep ingestion pipelines resilient on Day 1."*
- **🧩 Bomie 映射**：读取创作者 Campaign 配置；筛选缺失商户 ID 的异常记录。
- **⚠️ 坑点**：SQL 判断空值**必须写 \`IS NULL\`，绝不能写 \`= NULL\`**。
- **🕒 降级预案**：时间不够时 SQLBolt 只做 Lesson 1–2，死保 Python 全部练习。

---

## 📖 保姆级精细实操手册（Day 1｜手把手零基础版）

> **大白话理解**：\`list []\` 就像一排带编号的抽屉（第 0 格、第 1 格）；\`dict {}\` 就像贴了中文标签的档案袋（按标签名 \`"status"\` 找东西）。FDE 每天的工作就是从一堆档案袋里安全地抽出数据。

### Step 1｜Python 手把手实操（标准版 60m / 完整版 90m）
1. 在左侧文件树打开 \`day01/drill_01_python.py\`。
2. **逐行手敲（或先清空原 TODO 后敲入下面完整代码，注意每行缩进 4 个空格）**：
\`\`\`python
# 1. 列表里装了 4 个字典（模拟 4 条工单）
tickets = [
    {"id": "T-01", "intent": "refund",    "status": "open"},
    {"id": "T-02", "intent": "marketing", "status": "closed"},
    {"id": "T-03", "intent": "refund",    "status": "open"},
    {"id": "T-04", "intent": "bug",       "status": "closed"},
]

intent_counts = {}  # 空字典：用来存 {"refund": 2, ...}
open_ids = []       # 空列表：用来存 ["T-01", "T-03"]

# 2. 逐条遍历工单
for t in tickets:
    # 用 .get() 安全读取 intent；如果没有该字段就默认算 "unknown"
    intent = t.get("intent", "unknown")
    # 计数核心写法：以前出现过几次 + 1（没出现过默认 0）
    intent_counts[intent] = intent_counts.get(intent, 0) + 1

    # 如果状态是 open，就把工单 id 塞进 open_ids 列表
    if t.get("status") == "open":
        open_ids.append(t["id"])

print("Intent统计结果：", intent_counts)
print("未关闭工单id列表：", open_ids)
\`\`\`
3. 按 \`Cmd + S\` 保存，在终端运行：
\`\`\`bash
python3 day01/drill_01_python.py
\`\`\`
4. **✅ 预期终端输出（一字不差即通关）**：
\`\`\`text
Intent统计结果： {'refund': 2, 'marketing': 1, 'bug': 1}
未关闭工单id列表： ['T-01', 'T-03']
\`\`\`

### Step 2｜🧪【完整版专属｜刻意制造 KeyError 看 Traceback】
1. 在上面文件最后一行加上：\`print(tickets[0]["missing_field"])\`
2. 保存并运行 \`python3 day01/drill_01_python.py\`，终端最底部会出现红字：\`KeyError: 'missing_field'\`。
3. **悟透原理**：\`[]\` 强行取不存在的键会直接炸掉整批任务；\`.get(key, default)\` 会安全兜底。**看完报错后立刻删掉这一行坏代码并保存！**

### Step 3｜SQL 手把手实操（40m）
1. 打开浏览器 **SQLBolt** 完成 Lesson 1–3。
2. 打开 \`day07/mock_sql_runner.py\`，把 \`query\` 变量里面的 SQL 替换成下面语句并运行 \`python3 day07/mock_sql_runner.py\`：
\`\`\`sql
SELECT ticket_id, customer_id, status, created_at
FROM tickets
WHERE customer_id IS NULL
ORDER BY created_at DESC;
\`\`\`
3. **✅ 预期输出**：只会打印出 \`T-1003\`（它的 \`customer_id\` 是 \`None\`）。记住：**SQL 判空永远用 \`IS NULL\`，不能用 \`= NULL\`！**

### ⚠️ 今日高频报错 1 对 1 排查
- **\`IndentationError\`**：\`for\` 或 \`if\` 下面那行没空 4 格，用 \`Tab\` 补齐。
- **\`SyntaxError: expected ':'\`**：\`for t in tickets:\` 或 \`if ...:\` 行尾漏了英文冒号 \`:\`。

### ✅ 今日验收 Checkpoint
- [ ] \`drill_01_python.py\` 跑出预期两行结果
- [ ] 【完整版】亲手制造 \`KeyError\` 并看懂最后一行，随后恢复代码
- [ ] \`mock_sql_runner.py\` 查出 \`customer_id IS NULL\` 的行
- [ ] 大声朗读今日英文复盘 3 遍

### 🔍 真实红字 Traceback 逐行解剖（看懂它就再也不怕报错）
\`\`\`text
Traceback (most recent call last):
  File "day01/drill_01_python.py", line 14, in <module>   ◀── 第1步看这里：出错的文件和第 14 行
    print(tickets[0]["missing_field"])                    ◀── 第2步看这里：具体是哪一句炸了
KeyError: 'missing_field'                                 ◀── 第3步看这里（最核心）：字典里没有这个键！
\`\`\`
- **🎬 配套急救视频（9 分钟搞懂字典）**：[Corey Schafer: Python Dictionaries](https://www.youtube.com/watch?v=daefusXCwYo)`
            ),
            makeSprintLesson(
              'pysql-d2',
              'Day 2 · Python if/空值判定 + SQL AND/OR/IN（2h）',
              '分清 Python 中 0、""、None 的布尔陷阱；SQL 多条件组合过滤高延迟失败工单。',
              `### 🎯 今日目标
准确识别脏字段（空文本、None、合法 0 的区别）；写出多条件组合 SQL。

### 📝 学习内容（120 分钟）
1. **Python（60m）**：
   - 掌握 Python 真假判定：\`""\`、\`[]\`、\`{}\`、\`None\`、\`0\` 在 \`if x:\` 中都为 \`False\`；
   - **关键区分**：判断字符串是否为空用 \`if not text or not str(text).strip():\`；判断数字字段是否存在要用 \`if latency is None:\`（防止把合法的 \`0\` 当成缺失！）；
   - 在 \`drill_01_python.py\` 基础上增加脏数据标记列表 \`flagged = []\`。
2. **SQL（40m）**：SQLBolt Lesson 4–5；本地 \`tickets\` 表查询：
\`\`\`sql
SELECT ticket_id, customer_id, status, latency_ms
FROM tickets
WHERE status IN ('failed', 'open') AND latency_ms > 500
ORDER BY latency_ms DESC;
\`\`\`
3. **英文复盘（20m）**：口述 *"Why \`val is None\` is safer than \`if not val:\` when \`0\` is a valid numeric metric."*

- **🧩 Bomie 实战英文表达**：*"In Bomie's campaign telemetry, a \`0ms\` cache hit is completely valid—while an empty creator script is broken. Checking \`is None\` for numbers and \`.strip()\` for text ensures we never accidentally drop valid zero-latency rows."*
- **🏭 工业级 FDE/FDPM 场景**：*"At scale, FDEs and AI PMs separate true missing telemetry (\`NULL\`) from valid zeros (\`0\` refunds, \`0ms\` latency, \`0\` escalations) so executive conversion funnels and SLA dashboards don't get silently skewed."*
- **🧩 Bomie 映射**：识别创作者提交脚本中的空文本、缺失 \`merchant_id\` 的脏记录。
- **⚠️ 坑点**：\`0\` 在 \`if latency:\` 会被误判成缺失，业务数值一定要用 \`is None\`。
- **🕒 降级预案**：SQLBolt 可减半，保留本地 \`tickets\` 多条件查询。

---

## 📖 保姆级精细实操手册（Day 2｜手把手零基础版）

> **大白话理解**：Python 里 \`""\`（空字符串）、\`[]\`（空列表）、\`None\` 和数字 \`0\` 都会被 \`if not x:\` 当成“空/假”。但业务上 \`latency_ms = 0\` 是合法的 0 毫秒，绝对不能当成缺失！

### Step 1｜Python 手把手实操（60m）
1. 在 \`day01/drill_01_python.py\`（或新建 \`day01/day02_null_check.py\`）里手敲下面完整练习：
\`\`\`python
raw_records = [
    {"id": "M-1", "text": "咖啡店新品脚本", "latency_ms": 0},     # 合法 0ms！
    {"id": "M-2", "text": "   ",           "latency_ms": 120},   # 纯空格算空文本！
    {"id": "M-3", "text": "美甲套餐",       "latency_ms": None},  # 真正的缺失！
]

clean = []
flagged = []

for r in raw_records:
    text = r.get("text")
    latency = r.get("latency_ms")

    # 文本判空：None 或 strip() 去掉空格后为空
    if text is None or not str(text).strip():
        flagged.append((r["id"], "empty_text"))
        continue

    # 数值判空：必须用 is None，绝不能用 if not latency！
    if latency is None:
        flagged.append((r["id"], "missing_latency"))
        continue

    clean.append(r)

print("合格记录：", clean)
print("标记脏数据：", flagged)
\`\`\`
2. 保存运行，**✅ 预期输出**：\`M-1\`（\`latency_ms=0\`）成功保留在 \`clean\` 里；\`M-2\` 和 \`M-3\` 被精准标记进 \`flagged\`！

### Step 2｜SQL 手把手实操（40m）
1. 浏览器完成 SQLBolt Lesson 4–5。
2. 在 \`day07/mock_sql_runner.py\` 替换运行：
\`\`\`sql
SELECT ticket_id, customer_id, status, latency_ms
FROM tickets
WHERE status IN ('failed', 'open')
  AND latency_ms > 500
ORDER BY latency_ms DESC;
\`\`\`
3. **✅ 预期输出**：只返回状态为 \`failed\` 或 \`open\` 且耗时 >500ms 的高延迟工单。

### ⚠️ 今日高频报错 1 对 1 排查
- 把合法 \`0\` 误判为缺失：检查自己是不是写成了 \`if not latency:\`，改成 \`if latency is None:\`。
- SQL 报 \`no such column\`：确认字段名拼写为 \`latency_ms\`（带下划线）。

### ✅ 今日验收 Checkpoint
- [ ] \`M-1 (latency=0)\` 成功通过校验，未被误杀
- [ ] SQL \`IN\` + \`AND\` 多条件查询跑通
- [ ] 英文复盘口述 3 遍`
            ),
            makeSprintLesson(
              'pysql-d3',
              'Day 3 · Python try/except 精准捕获 + SQL GROUP BY 聚合（2h）',
              '拒绝裸 except: pass，只捕获 ValueError/TypeError；SQL 分组统计均值与总数。',
              `### 🎯 今日目标
写出精准 \`try/except\` 清洗骨架；用 SQL \`GROUP BY\` 计算分组指标。

### 📝 学习内容（120 分钟）
1. **Python（60m）**：
   - 启动 \`day02/drill_02_dirty_json.py\`，写出类型转换函数：
\`\`\`python
def parse_positive_int(val):
    try:
        n = int(val)
        return n if n > 0 else None
    except (ValueError, TypeError):
        return None
\`\`\`
2. **SQL（40m）**：SQLBolt Lesson 6–8；本地统计不同状态的工单数与平均耗时：
\`\`\`sql
SELECT status, COUNT(*) AS cnt, ROUND(AVG(latency_ms), 1) AS avg_ms
FROM tickets
WHERE latency_ms > 0
GROUP BY status;
\`\`\`
3. **英文复盘（20m）**：*"I catch specific exceptions like \`ValueError\` and \`TypeError\`—never a bare \`except: pass\` that silently swallows bugs."*

- **🧩 Bomie 实战英文表达**：*"When Bomie ingests merchant budget and duration fields, creators sometimes paste strings like \`'TBD'\` or \`'30s'\`. Catching \`(ValueError, TypeError)\` isolates those rows cleanly without swallowing real code bugs like a \`NameError\`."*
- **🏭 工业级 FDE/FDPM 场景**：*"In production AI pipelines, catching explicit exception classes—never a bare \`except: pass\`—is non-negotiable for observability, ensuring genuine logic regressions still trigger PagerDuty or Sentry alerts."*
- **🧩 Bomie 映射**：清洗创作者上传的脏数值；统计不同商户类目 Campaign 平均耗时。
- **⚠️ 坑点**：禁止写裸 \`except:\` 吞掉所有报错（包括拼写错误 \`NameError\`）。
- **🕒 降级预案**：减少 SQLBolt 习题，保证跑通本地 \`GROUP BY\`。

---

## 📖 保姆级精细实操手册（Day 3｜手把手零基础版）

> **大白话理解**：\`try / except\` 就像汽车的安全气囊——你先试着开（\`try\`），真撞车了（报错）气囊弹出（\`except\`），单条数据坏了但整批脚本不翻车！

### Step 1｜Python 手把手实操（60m）
1. 打开 \`day02/drill_02_dirty_json.py\`，先写一个独立的清洗函数并测试它：
\`\`\`python
def parse_positive_int(val):
    try:
        n = int(val)          # 尝试转成整数（"310" -> 310）
        if n > 0:
            return n
        return None           # 0 或负数视作非法延迟
    except (ValueError, TypeError):
        # "abc" 触发 ValueError，None 触发 TypeError
        return None

test_inputs = ["100", "abc", None, "-50", "20"]
for item in test_inputs:
    print(f"输入={item!r:6} -> 输出={parse_positive_int(item)}")
\`\`\`
2. 运行后 **✅ 预期输出**：\`"100" -> 100\`，\`"abc" -> None\`，\`None -> None\`，\`"-50" -> None\`，\`"20" -> 20\`。

### Step 2｜🧪【完整版专属｜亲眼见识裸 except 的坑】
临时把上面函数的 \`except (ValueError, TypeError):\` 改成裸 \`except:\`，并在下面写一句故意拼错变量名的代码：\`print(parse_positive_int(unknown_var))\`。运行你会发现程序**不报 \`NameError\` 直接静默返回**！理解后立刻改回 \`except (ValueError, TypeError):\` 并删掉测试行。

### Step 3｜SQL 手把手实操（40m）
1. 浏览器完成 SQLBolt Lesson 6–8。
2. 在 \`day07/mock_sql_runner.py\` 运行：
\`\`\`sql
SELECT status, COUNT(*) AS cnt, ROUND(AVG(latency_ms), 1) AS avg_ms
FROM tickets
WHERE latency_ms > 0
GROUP BY status;
\`\`\`

### ✅ 今日验收 Checkpoint
- [ ] \`parse_positive_int\` 5 个测试输入全部输出正确
- [ ] 能口述为什么禁止写裸 \`except: pass\`
- [ ] \`GROUP BY\` 聚合查询跑通 + 英文复盘口述

### 🖼️ \`try / except\` 安全气囊控制流图解
\`\`\`text
输入 val ("abc" / "100" / None)
   │
   ▼
[ try: int(val) ]
   ├── 成功 ("100") ──▶ 返回整数 100 ──▶ 放入 clean_records
   └── 报错 (ValueError / TypeError) ──▶ 触发 [ except ] 气囊 ──▶ 返回 None ──▶ 放入 bad_rows 死信列表
\`\`\`
- **🎬 配套急救视频（10 分钟吃透异常处理）**：[Corey Schafer: Using Try/Except Blocks](https://www.youtube.com/watch?v=NIWwJbo-9_8)`
            ),
            makeSprintLesson(
              'pysql-d4',
              'Day 4 · JSON/JSONL 死信隔离 + SQL HAVING/CASE WHEN（含 Debug 缓冲）',
              '完成完整脏数据清洗与死信隔离；区分 WHERE vs HAVING 与 CASE WHEN 分桶；主动造错练 Traceback。',
              `### 🎯 今日目标
读写 JSON/JSONL 文件；完成 \`drill_02_dirty_json.py\` 死信隔离；掌握 \`CASE WHEN\` 分桶并强化 Traceback 调试肌肉。

### 📝 学习内容（120 分钟）
1. **Python（60m）**：
   - 用 \`pathlib.Path\` 读取 \`data/tickets_dirty.json\` 与逐行解析 \`data/eval_set.jsonl\`；
   - 完成 \`drill_02_dirty_json.py\`，将无效行归入 \`bad_rows\` 死信列表并附带 \`reason\`；
   - **🛑 Debug 缓冲小练（15m）**：故意把 \`eval_set.jsonl\` 某一行删掉一个引号，运行看 \`json.JSONDecodeError\`，学会逐行定位脏数据。
2. **SQL（40m）**：SQLBolt Lesson 9–11；本地 \`CASE WHEN\` 分桶 + \`HAVING\`：
\`\`\`sql
SELECT
    CASE WHEN latency_ms < 300 THEN 'fast'
         WHEN latency_ms <= 800 THEN 'normal'
         ELSE 'slow' END AS bucket,
    COUNT(*) AS cnt
FROM tickets
WHERE latency_ms > 0
GROUP BY bucket
HAVING COUNT(*) >= 2;
\`\`\`
3. **英文复盘（20m）**：
> *"I quarantine malformed records into a dead-letter list with failure reasons instead of letting one bad record crash the whole batch."*

> 💡 **细节注意 & 防除零铁律**：
- **防整除截断**：分子乘以 \`100.0\`（浮点数），否则整数相除会被截断为 \`0\`；
- **防除零崩溃（\`NULLIF\`）**：用 \`NULLIF(COUNT(*), 0)\` 包住分母，避免空数据集时直接报错：
  \`COUNT(CASE WHEN status='failed' THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0) AS failure_pct\`
- **NULL 运算铁律**：任何涉及 \`NULL\` 的算术运算结果都是 \`NULL\`；判断空值必须用 \`IS NULL\`。
> 👉 **面试官追问模拟**：*"How do you compute failure percentage safely in SQL without a division-by-zero crash?"*

- **🧩 Bomie 实战英文表达**：*"Across Bomie's 48 creators, if 3 out of 100 campaign drafts have malformed JSON, we route those 3 into a dead-letter list with explicit failure reasons so the other 97 still launch on time—cutting creator TTV without sacrificing safety."*
- **🏭 工业级 FDE/FDPM 场景**：*"In enterprise batch processing (like nightly 10M-row LLM enrichment), dead-letter queues (DLQs) plus \`NULLIF(COUNT(*), 0)\` in SQL prevent a single poison pill or empty cohort from crashing the whole job."*
- **🧩 Bomie 映射**：把不合格 Campaign 归入死信列表；对执行耗时做 fast/normal/slow 分桶。
- **⚠️ 坑点**：JSONL 文件每行是一个独立 JSON，不能直接整体 \`json.loads(text)\`。
- **🕒 降级预案**：跳过部分 SQLBolt，保住本地 \`CASE WHEN\` 与 \`bad_rows\` 清洗。
- **📆 周末小复盘**：重跑 Day 1–Day 4 全部脚本，主动制造 2 个 Bug 练习看 Traceback。

---

## 📖 保姆级精细实操手册（Day 4｜手把手零基础版）

> **大白话理解**：**死信列表（Dead-Letter List）**就是“问题件暂存筐”——10 条数据里第 3 条坏了，我们把它扔进筐里记下原因，剩下 9 条继续正常处理，绝不让整条流水线停摆。

### Step 1｜Python 完整清洗 + 死信隔离实操（60m）
1. 在 \`day02/drill_02_dirty_json.py\` 敲入下面完整代码并运行 \`python3 day02/drill_02_dirty_json.py\`：
\`\`\`python
import json
from pathlib import Path

def parse_positive_int(val):
    try:
        n = int(val)
        return n if n > 0 else None
    except (ValueError, TypeError):
        return None

raw_data = json.loads(Path("data/tickets_dirty.json").read_text(encoding="utf-8"))
clean_records = []
bad_rows = []

for row in raw_data:
    cid = row.get("customer_id")
    text = row.get("text")
    if not cid or text is None or not str(text).strip():
        bad_rows.append({"ticket_id": row.get("ticket_id"), "reason": "missing_cid_or_text"})
        continue

    latency = parse_positive_int(row.get("latency_ms"))
    if latency is None:
        bad_rows.append({"ticket_id": row.get("ticket_id"), "reason": "invalid_latency"})
        continue

    row["latency_ms"] = latency
    clean_records.append(row)

print(f"干净记录数: {len(clean_records)} , 死信脏记录数: {len(bad_rows)}")
print("脏记录详情：", bad_rows)
\`\`\`
2. **✅ 预期输出**：\`干净记录数: 7 , 死信脏记录数: 3\`（\`T-1003\`、\`T-1006\`、\`T-1009\` 被精准隔离）。

### Step 2｜🧪【完整版专属｜JSONL 逐行定位坏行】
在终端用 Python 逐行读 \`data/eval_set.jsonl\`：
\`\`\`python
for line_no, line in enumerate(Path("data/eval_set.jsonl").read_text(encoding="utf-8").splitlines(), 1):
    if not line.strip():
        continue
    obj = json.loads(line)
\`\`\`
试试在副本文件里删掉第 3 行一个引号，看看 \`line_no\` 如何帮你秒定位坏行！

### Step 3｜SQL \`CASE WHEN\` + \`HAVING\` + \`NULLIF\` 防除零（40m）
在 \`day07/mock_sql_runner.py\` 依次运行：
\`\`\`sql
SELECT
    CASE WHEN latency_ms < 300 THEN 'fast'
         WHEN latency_ms <= 800 THEN 'normal'
         ELSE 'slow' END AS bucket,
    COUNT(*) AS cnt
FROM tickets
WHERE latency_ms > 0
GROUP BY bucket
HAVING COUNT(*) >= 2;
\`\`\`
记住防除零公式：\`COUNT(CASE WHEN status='failed' THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0)\`。

### ✅ 今日验收 Checkpoint
- [ ] \`drill_02_dirty_json.py\` 输出 7 条干净 + 3 条死信
- [ ] SQL \`CASE WHEN\` + \`HAVING\` + \`NULLIF\` 跑通
- [ ] 【周末小复盘】重跑 Day 1–4 全部脚本，主动造 2 个错练习读 Traceback

### 🖼️ 死信隔离（Dead-Letter Quarantine）分流示意图
\`\`\`text
data/tickets_dirty.json (10 条原始工单)
   ├── 7 条字段齐全且 latency > 0  ──▶ clean_records (进入后续 API / SQL 流程)
   └── 3 条缺失 cid / 空文本 / 负耗时 ──▶ bad_rows (记录 ticket_id + reason，不崩溃！)
\`\`\`
- **🎬 配套急救视频**：[Corey Schafer: Working with JSON Data](https://www.youtube.com/watch?v=9N6a-VLBa2I)`
            ),
            makeSprintLesson(
              'pysql-d5',
              'Day 5 · Python Set/Counter 对账 + SQL LEFT JOIN 查孤儿记录（2h）',
              'FDE 客户现场第一天最高频排查动作：Python 集合差集 + SQL LEFT JOIN ... WHERE IS NULL。',
              `### 🎯 今日目标
用 \`set\` 与 \`Counter\` 完成数据对账与 Top-N 统计；掌握 SQL \`LEFT JOIN\` 查孤儿记录黄金模板。

### 📝 学习内容（120 分钟）
1. **Python（60m）**：完成 \`day03/drill_03_sets_counter.py\`：
\`\`\`python
silent_customers = all_enterprise_customers - active_ticket_customers   # {'C-06'}
orphan_accounts = active_ticket_customers - all_enterprise_customers    # {'C-99'}
top2_errors = Counter(error_logs).most_common(2)
\`\`\`
2. **SQL（40m）**：跑通两条 FDE 必考对账 SQL：
\`\`\`sql
-- 找零工单的签约 Ghost 客户
SELECT c.customer_id, c.company_name
FROM customers c LEFT JOIN tickets t ON c.customer_id = t.customer_id
WHERE t.ticket_id IS NULL;

-- 找关联不到客户的孤儿脏工单
SELECT t.ticket_id, t.customer_id
FROM tickets t LEFT JOIN customers c ON t.customer_id = c.customer_id
WHERE c.customer_id IS NULL;
\`\`\`
3. **英文复盘（20m）**：
> *"I use set operations in Python and \`LEFT JOIN ... WHERE IS NULL\` in SQL to surface silent customers and orphan records during a Day-1 data audit."*

🤔 **FDPM 高频权衡思考题**：*什么时候把逻辑放进 Python 脚本，什么时候下推给 SQL？*
- **下推给 SQL**：大数据集过滤、聚合、多表 Join（避免把几十万行原始数据拉进本地内存）；
- **放在 Python**：非结构化文本处理、复杂多步业务逻辑、JSON 解析与 LLM API 调用。
> 👉 **面试官追问模拟**：*"Why not pull all rows into Python and compute everything in-script? When do you push computation down to SQL?"*

- **🧩 Bomie 实战英文表达**：*"At Bomie, we reconcile signed merchants against active campaign submitters using Python sets and SQL \`LEFT JOIN ... WHERE IS NULL\`—immediately surfacing silent stores that need CSM onboarding and orphan records from sync bugs."*
- **🏭 工业级 FDE/FDPM 场景**：*"On Day 1 of any Glean or Palantir deployment, FDEs run \`LEFT JOIN ... WHERE right.id IS NULL\` across identity and document tables to catch permission-sync gaps and orphaned records before users ever touch the AI."*
- **🧩 Bomie 映射**：对账“已签约商户” vs “实际提交 Campaign 商户”，揪出静默客户与孤儿数据。
- **⚠️ 坑点**：\`LEFT JOIN\` 判断右表无匹配只能写 \`WHERE right.id IS NULL\`，不能放 \`ON\` 条件里。
- **🕒 降级预案**：**今日内容全为核心必考，尽量不删减！**

---

## 📖 保姆级精细实操手册（Day 5｜手把手零基础版）

> **大白话理解**：FDE 到客户现场第一天必做 **数据对账（Reconciliation）**——左手 CRM 签约客户名单，右手实际工单表，用集合一减，马上知道谁交了钱没用（静默客户）、谁没签约却冒出来（孤儿脏数据）。

### Step 1｜Python \`Set\` 与 \`Counter\` 实操（60m）
1. 打开 \`day03/drill_03_sets_counter.py\`，手敲完整代码并运行 \`python3 day03/drill_03_sets_counter.py\`：
\`\`\`python
from collections import Counter

all_enterprise_customers = {"C-01", "C-02", "C-03", "C-04", "C-06"}
active_ticket_customers = {"C-01", "C-02", "C-03", "C-04", "C-99"}

silent_customers = all_enterprise_customers - active_ticket_customers
orphan_accounts = active_ticket_customers - all_enterprise_customers

error_logs = ["429_rate_limit", "502_bad_gateway", "429_rate_limit", "timeout", "429_rate_limit", "502_bad_gateway"]
top2_errors = Counter(error_logs).most_common(2)

print("签约但零工单静默客户：", silent_customers)
print("孤儿账号（有工单，无签约档案）：", orphan_accounts)
print("Top2错误：", top2_errors)
\`\`\`
2. **✅ 预期输出**：\`{'C-06'}\`、\`{'C-99'}\`、\`[('429_rate_limit', 3), ('502_bad_gateway', 2)]\`。

### Step 2｜SQL \`LEFT JOIN\` 查孤儿记录实操（40m）
在 \`day07/mock_sql_runner.py\` 分别运行这两条查询，对比结果：
\`\`\`sql
-- 1) 找零工单的签约 Ghost 客户（预期输出 C-06 GhostCorp）
SELECT c.customer_id, c.company_name
FROM customers c
LEFT JOIN tickets t ON c.customer_id = t.customer_id
WHERE t.ticket_id IS NULL;
\`\`\`
\`\`\`sql
-- 2) 找关联不到客户的孤儿脏工单（预期输出 T-1003 NULL, T-1011 C-99）
SELECT t.ticket_id, t.customer_id
FROM tickets t
LEFT JOIN customers c ON t.customer_id = c.customer_id
WHERE c.customer_id IS NULL;
\`\`\`

### ✅ 今日验收 Checkpoint
- [ ] \`drill_03_sets_counter.py\` 输出完全匹配
- [ ] 两条 \`LEFT JOIN ... WHERE IS NULL\` SQL 跑通（记住条件不能写进 \`ON\`）
- [ ] 能流利回答：大数据集下推给 SQL、小数据集/非结构化文本用 Python

### 🖼️ The Big 4 SQL Joins 可视化速记图（再也不混淆 INNER vs LEFT JOIN）
\`\`\`text
   Table A (左表: customers)     Table B (右表: tickets)
┌─────────────────────────┐   ┌─────────────────────────┐
│ C-01 | Acme Retail      │   │ T-1001 | C-01 | open    │
│ C-06 | GhostCorp (无单)  │   │ T-1011 | C-99 | failed  │
└─────────────────────────┘   └─────────────────────────┘
\`\`\`
| Join 类型 | 左表 (A) 保留谁？ | 右表 (B) 保留谁？ | 匹配不上时怎么办？ |
|---|---|---|---|
| **INNER JOIN** | 只保留两边都有的 (\`C-01\`) | 只保留两边都有的 | 丢弃 \`C-06\` 和 \`C-99\` |
| **LEFT JOIN** | **全部保留** (\`C-01, C-06\`) | 只保留匹配上的 | \`C-06\` 的工单列全部填 **\`NULL\`**（用 \`WHERE t.ticket_id IS NULL\` 精准抓出！） |

- **🔗 互动练习直达**：[SQLBolt Lesson 6–7 (JOINs)](https://sqlbolt.com/)`
            ),
            makeSprintLesson(
              'pysql-d6',
              'Day 6 · LLM API 基础、HTTP 状态码边界 + SQL CTE (WITH)（2h）',
              '掌握 requests.Session 与 timeout；分清 429/502/503 可重试 vs 400/401 绝不重试；用 CTE 分层写 SQL。',
              `### 🎯 今日目标
理解 API 超时与 HTTP 错误码重试边界；用 SQL \`CTE (WITH ...)\` 分层拆解复杂查询。

### 📝 学习内容（120 分钟）
1. **Python（60m）**：
   - 跑通 \`day04/drill_04_llm_classify.py\`，学习 \`requests.Session\` + \`timeout=10\` + \`resp.raise_for_status()\`；
   - **看懂大模型 API 请求的标准 Payload 长相（Eval 场景务必设 \`temperature: 0.0\`）**：
\`\`\`python
payload = {
    "model": "gpt-4o-mini",
    "messages": [
        {"role": "system", "content": "You are a compliance checker. Return JSON: {\\"is_safe\\": bool, \\"reason\\": str}."},
        {"role": "user", "content": creator_script_text}
    ],
    "temperature": 0.0  # 最大程度降低随机性；NOTE: 仍不保证 100% 绝对确定性
}
\`\`\`
   - **必背 HTTP 错误码重试边界表**：
     - ✅ **可重试（瞬时故障）**：\`429 Too Many Requests\`（限流）、\`502 / 503 / 504\`（网关/上游抖动）、\`Timeout\`
     - ❌ **绝不重试（越试越错）**：\`400 Bad Request\`（参数格式错）、\`401 / 403\`（API Key 错/无权限）、\`404\`
2. **SQL（40m）**：用 \`WITH valid_tickets AS (...)\` 先过滤脏行，再 \`JOIN customers\` 算各 \`tier\` 失败率（注意 \`100.0 * ... / NULLIF(COUNT(*), 0)\`）。
3. **英文复盘（20m）**：*"Setting temperature to zero minimizes randomness, though it doesn't guarantee absolute determinism—so we still rely on regression evals, and only retry transient 429s and 5xx timeouts, never 400s or 401s."*

- **🧩 Bomie 实战英文表达**：*"For Bomie's compliance pre-check API, we set \`temperature=0.0\` to minimize variance—while knowing it isn't 100% deterministic—and fail fast on 400/401 payload or auth errors instead of burning token budget on useless retries."*
- **🏭 工业级 FDE/FDPM 场景**：*"At OpenAI or Anthropic customer deployments, separating retryable \`429/5xx\` faults from non-retryable \`400/401\` errors—and organizing SQL diagnostics with \`CTE\`s—is baseline engineering hygiene."*
- **🧩 Bomie 映射**：调用 LLM 预检 API 检测违规词；分层统计不同等级商户 Campaign 失败率。
- **⚠️ 坑点**：对 \`400/401\` 无脑重试会浪费额度甚至触发封号；大表场景下多个 CTE 可能带来物化开销。
- **🕒 降级预案**：\`FastAPI\` 示例只看懂路由概念，**不做编码练习**。

---

## 📖 保姆级精细实操手册（Day 6｜手把手零基础版）

> **大白话理解**：调大模型 API 就像打电话订餐——\`timeout=10\` 是等 10 秒没人接就挂掉；对方占线（\`429/502\`）可以过会儿再打；但如果你报错了门牌号（\`400\`）或没带会员卡（\`401\`），打 100 次还是被拒，绝不能重试！

### Step 1｜Python API Payload 与错误码边界实操（60m）
1. 确保已安装 \`requests\`：\`pip3 install requests\`。
2. 打开 \`day04/drill_04_llm_classify.py\`，手敲并运行结构化解析与状态码分流逻辑：
\`\`\`python
import json

# 1. 标准大模型 API Payload 结构（重点看 temperature: 0.0）
payload = {
    "model": "gpt-4o-mini",
    "messages": [
        {"role": "system", "content": "Classify ticket into JSON: {intent, urgency}."},
        {"role": "user", "content": "Double charged \$49.99 on my card!"},
    ],
    "temperature": 0.0,  # 最大程度降低随机性；NOTE: 仍不保证 100% 绝对确定性
}

# 2. HTTP 状态码分类处理函数
def classify_http_error(status_code: int) -> str:
    if status_code in (429, 502, 503, 504):
        return "RETRY_WITH_BACKOFF"  # 瞬时故障/限流，可重试
    if status_code in (400, 401, 403, 404):
        return "FAIL_FAST_NO_RETRY"  # 入参或鉴权错，绝不重试！
    return "UNKNOWN_ERROR"

print("429 处理策略:", classify_http_error(429))
print("401 处理策略:", classify_http_error(401))
\`\`\`

### Step 2｜SQL \`CTE (WITH ...)\` + \`NULLIF\` 实操（40m）
在 \`day07/mock_sql_runner.py\` 运行：
\`\`\`sql
WITH valid_tickets AS (
    SELECT * FROM tickets WHERE latency_ms > 0
)
SELECT
    c.tier,
    COUNT(v.ticket_id) AS total_cnt,
    ROUND(
        COUNT(CASE WHEN v.status = 'failed' THEN 1 END) * 100.0
        / NULLIF(COUNT(v.ticket_id), 0),
        1
    ) AS failure_pct
FROM customers c
LEFT JOIN valid_tickets v ON c.customer_id = v.customer_id
GROUP BY c.tier;
\`\`\`

### ✅ 今日验收 Checkpoint
- [ ] 默写 LLM Payload 3 个核心字段（\`model\` / \`messages\` / \`temperature\`）及 \`temperature=0.0\` 局限
- [ ] 默写 \`429/502/503\` vs \`400/401\` 重试边界
- [ ] CTE + \`NULLIF\` SQL 跑通 + 英文复盘口述

### 🖼️ HTTP 状态码分流决策树（面试必画）
\`\`\`text
requests.post(..., timeout=10)
   ├── 200 OK           ──▶ json.loads() 解析结构化结果
   ├── 429 / 502 / 503  ──▶ 瞬时限流/抖动 ──▶ ✅ 走指数退避 + Jitter 重试
   └── 400 / 401 / 403  ──▶ 入参错/Key错  ──▶ ❌ 立即 Fail-Fast（绝不重试！）
\`\`\`
- **🎬 配套急救视频**：[Corey Schafer: Python Requests Tutorial](https://www.youtube.com/watch?v=tb8gHvYlCF8)`
            ),
            makeSprintLesson(
              'pysql-d7',
              'Day 7 · 指数退避重试 + SQL 窗口函数 ROW_NUMBER 去重（2h）',
              '完成带重试边界的指数退避脚本；用 ROW_NUMBER() OVER (PARTITION BY ...) 对重复流水去重。',
              `### 🎯 今日目标
手写指数退避重试逻辑；彻底掌握 \`ROW_NUMBER()\` 事件流去重。

### 📝 学习内容（120 分钟）
1. **Python（60m）**：完成 \`day05/drill_05_retry_timeout.py\`，实现 \`0.2s -> 0.4s -> 0.8s\` 退避与最终 Fallback 兜底：
\`\`\`python
for attempt in range(1, max_retries + 1):
    try:
        return flaky_api_call(query)
    except TimeoutError:
        if attempt == max_retries:
            return f"FALLBACK: queued_for_human ({query})"
        time.sleep(delay)
        delay *= 2
\`\`\`
   - **💡 面试高频补充：Exponential Backoff with Jitter（防惊群效应）**：单纯 \`delay *= 2\` 在高并发下会让所有失败客户端在**同一时刻**一起重试，瞬间把上游 API 再次打挂（**Thundering Herd 惊群效应**）。生产环境会加随机抖动（\`random.uniform(0, 0.2)\`）打散重试时间。
   - 👉 **面试官追问模拟**：*"What is one major risk of naive exponential backoff without jitter?"*
2. **SQL（40m）**：在 \`fde_practice.db\` 跑通 \`ROW_NUMBER()\` 去重（\`T-1001\` 有两条状态，取最新一条）：
\`\`\`sql
WITH ranked AS (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY ticket_id ORDER BY created_at DESC) AS rn
    FROM tickets
)
SELECT ticket_id, customer_id, status, created_at FROM ranked WHERE rn = 1;
\`\`\`
3. **英文复盘（20m）**：*"For duplicate webhook events, I deduplicate with \`ROW_NUMBER() OVER (PARTITION BY id ORDER BY created_at DESC)\` and keep \`rn = 1\`."*

- **🧩 Bomie 实战英文表达**：*"During Bomie's BFCM burst traffic, naive retries would hammer our vendor API all at once. Adding exponential backoff with random jitter—plus \`ROW_NUMBER()\` dedup on webhook events—keeps the pipeline stable and falls back to human review after 3 tries."*
- **🏭 工业级 FDE/FDPM 场景**：*"In high-throughput enterprise agents, backoff with jitter prevents thundering-herd outages, while \`ROW_NUMBER() OVER (PARTITION BY id ORDER BY created_at DESC)\` is the universal SQL pattern to snapshot latest state from duplicate webhook streams."*
- **🧩 Bomie 映射**：预检服务限流自动退避；达人多次提交视频版本时只取最新版。
- **⚠️ 坑点**：去重必须用窗口函数 \`ROW_NUMBER\`，不能用 \`GROUP BY\`（拿不到完整最新行字段）。
- **🕒 降级预案**：今日 \`ROW_NUMBER\` 必须掌握，其他窗口函数留到 Day 8。
- **📆 半程周末复盘**：重跑 Day 1–Day 7 所有 \`drill_*.py\`，整理自己的 Bug 错题本。

---

## 📖 保姆级精细实操手册（Day 7｜手把手零基础版）

> **大白话理解**：如果 100 个用户同时失败，大家都死板地等整整 1 秒后一起重连，服务器会在第 1.0 秒再次被同时打爆——这就是 **Thundering Herd（惊群效应）**。加个随机抖动 \`jitter\` 让每个人错开几十毫秒，服务器就活过来了。

### Step 1｜Python 指数退避 + Jitter 实操（60m）
打开 \`day05/drill_05_retry_timeout.py\`，手敲下面完整代码并运行 \`python3 day05/drill_05_retry_timeout.py\`：
\`\`\`python
import random
import time

def flaky_api_call(query: str) -> str:
    if random.random() < 0.7:
        raise TimeoutError("429 / Gateway Timeout")
    return f"OK: {query}"

def call_with_retry(query: str, max_retries: int = 3) -> str:
    delay = 0.2
    for attempt in range(1, max_retries + 1):
        try:
            return flaky_api_call(query)
        except TimeoutError as e:
            if attempt == max_retries:
                return f"FALLBACK: queued_for_human ({query})"
            jitter = random.uniform(0, 0.15)  # 随机抖动打散重试时间
            wait_s = delay + jitter
            print(f"第 {attempt} 次失败({e})，等待 {wait_s:.2f}s 后重试...")
            time.sleep(wait_s)
            delay *= 2  # 0.2 -> 0.4 -> 0.8
    return "FALLBACK"

print(call_with_retry("T-1008 webhook outage"))
\`\`\`

### Step 2｜SQL \`ROW_NUMBER()\` 去重实操（40m）
在 \`day07/mock_sql_runner.py\` 运行，观察 \`T-1001\` 的两条记录如何只保留最新一条 \`resolved\`：
\`\`\`sql
WITH ranked AS (
    SELECT
        ticket_id, customer_id, status, created_at,
        ROW_NUMBER() OVER (PARTITION BY ticket_id ORDER BY created_at DESC) AS rn
    FROM tickets
)
SELECT ticket_id, customer_id, status, created_at
FROM ranked
WHERE rn = 1;
\`\`\`

### ✅ 今日验收 Checkpoint & 半程复盘
- [ ] \`drill_05_retry_timeout.py\` 多次运行都能看到退避日志或优雅 Fallback
- [ ] \`ROW_NUMBER()\` SQL 跑通，\`T-1001\` 精确保留 \`14:30:00 resolved\`
- [ ] 重跑 Day 1–7 全部脚本，把踩过的错写进错题本

### 🖼️ \`ROW_NUMBER()\` 窗口函数逐行变化过程（看得见的去重原理）
\`\`\`text
原表 tickets (T-1001 重复两条):              加了 ROW_NUMBER() OVER (PARTITION BY ticket_id ORDER BY created_at DESC):
┌─────────┬──────────┬──────────────────┐    ┌─────────┬──────────┬──────────────────┬────┐
│ T-1001  │ open     │ 2026-11-01 09:00 │ ─▶ │ T-1001  │ resolved │ 2026-11-01 14:30 │ 1  │ ◀── WHERE rn = 1 保留！
│ T-1001  │ resolved │ 2026-11-01 14:30 │ ─▶ │ T-1001  │ open     │ 2026-11-01 09:00 │ 2  │ ◀── 丢弃
└─────────┴──────────┴──────────────────┘    └─────────┴──────────┴──────────────────┴────┘
\`\`\``
            ),
          ],
        },
      ],
    },
    {
      id: 'pysql-mod-2',
      title: '模块三｜阶段二（Day 8–Day 14）：缺口补齐、Eval 闭环、作品集与 Mock',
      description: '补齐 logging、JSON Schema、幂等性、20 题 Eval Harness、端到端串烧、Day 11 架构缓冲、GitHub 作品集输出与全真模拟面试。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'pysql-sub-2',
          title: 'Day 8 – Day 14 每日详细教材',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            makeSprintLesson(
              'pysql-d8',
              'Day 8 · Python logging 日志规范 + SQL 窗口函数进阶 RANK/LAG（2h）',
              '告别 print()，用 logging 分级记录信息与死信；掌握 RANK/DENSE_RANK 区别与 LAG 环比分析。',
              `### 🎯 今日目标
用 \`logging\` 改造清洗脚本；掌握窗口函数全家桶（\`ROW_NUMBER / RANK / DENSE_RANK / LAG\`）。

### 📝 学习内容（120 分钟）
1. **Python（60m）**：
\`\`\`python
import logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logging.info("Loaded %d raw tickets", len(tickets))
logging.warning("Dead-letter row %s: missing customer_id", row.get("ticket_id"))
\`\`\`
2. **SQL（40m）**：在 \`orders\` 表练习 \`LAG()\` 算每个客户相邻两笔订单金额变化；背熟 \`[100, 100, 90]\` 下 \`ROW_NUMBER(1,2,3)\` vs \`RANK(1,1,3)\` vs \`DENSE_RANK(1,1,2)\`。
   - **🚀 SQL 慢查询防身术（10m 性能意识）**：如果客户表有 100 万行查得很慢，第一反应是用 \`EXPLAIN QUERY PLAN\` 看是不是走了全表扫描（Full Table Scan），并推动工程团队在高频过滤列（如 \`customer_id, status\`）加**复合索引（Composite Index）**。
3. **英文复盘（20m）**：口述为什么生产脚本用 \`logging\` 而不是 \`print\`，以及 *"When a query drags, my first instinct is to check for a Full Table Scan and add a composite index on high-frequency filter columns."*

- **🧩 Bomie 实战英文表达**：*"In Bomie's merchant rollout, replacing \`print()\` with structured \`logging\` lets us filter warnings and trace exactly which store's campaign failed, while \`LAG()\` in SQL tracks week-over-week creator TTV improvements."*
- **🏭 工业级 FDE/FDPM 场景**：*"In production FDE/AI PM ops, structured \`INFO/WARNING/ERROR\` logs feed Datadog alerts, and checking \`EXPLAIN QUERY PLAN\` for Full Table Scans is the fastest way to diagnose slow customer analytics queries."*
- **🧩 Bomie 映射**：对比商户相邻两次 Campaign 耗时/预算变化；把清洗日志接入告警看板。
- **🕒 降级预案**：\`LAG\` 可选学，\`logging\` 概念看懂并跑通示例即可。

---

## 📖 保姆级精细实操手册（Day 8｜手把手零基础版）

### Step 1｜Python \`logging\` 实操（60m）
新建 \`day05/logging_demo.py\`，亲自对比 \`print\` 和 \`logging\`：
\`\`\`python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

logging.info("开始清洗 10 条商户工单...")
logging.warning("隔离脏数据: ticket_id=%s, reason=%s", "T-1003", "missing_customer_id")
logging.error("上游接口超时超过 3 次，已转人工队列")
\`\`\`
运行后你会看到每行自动带上精确到毫秒的时间戳和 \`[INFO]/[WARNING]/[ERROR]\` 标签。

### Step 2｜SQL \`LAG()\` 环比 + \`EXPLAIN QUERY PLAN\` 实操（40m）
在 \`day07/mock_sql_runner.py\` 分别运行这两条：
\`\`\`sql
-- 1) 用 LAG() 看每个客户上一笔订单金额
SELECT customer_id, order_id, created_at, amount_usd,
       LAG(amount_usd) OVER (PARTITION BY customer_id ORDER BY created_at) AS prev_amount
FROM orders;
\`\`\`
\`\`\`sql
-- 2) 看 SQLite 执行计划（是否出现 SCAN tickets 全表扫描）
EXPLAIN QUERY PLAN
SELECT * FROM tickets WHERE customer_id = 'C-01';
\`\`\`

### ✅ 今日验收 Checkpoint
- [ ] \`logging\` 脚本跑出分级时间戳日志
- [ ] \`LAG()\` 环比 SQL 与 \`EXPLAIN QUERY PLAN\` 跑通
- [ ] 能分清 \`ROW_NUMBER (1,2,3)\` vs \`RANK (1,1,3)\` vs \`DENSE_RANK (1,1,2)\``
            ),
            makeSprintLesson(
              'pysql-d9',
              'Day 9 · JSON Schema 校验 + 剥离 Markdown 包裹 + Idempotency 幂等性（2h）',
              '解决大模型返回 ```json ... ``` 导致解析报错的经典坑；吃透重试与 Webhook 场景的幂等性设计。',
              `### 🎯 今日目标
处理 LLM 输出的脏 Markdown 包裹并做轻量 Schema 校验；深刻理解**幂等性（Idempotency）**在 Agent 部署中的作用。

### 📝 学习内容（120 分钟）
1. **Python（60m）**：手写一个剥离 \`\`\`json\`\`\` 围栏 + 必填字段校验函数（**兼容 Python 3.8 及以下写法**，避免 \`removeprefix\` 报错）：
\`\`\`python
def parse_llm_json(raw_text: str, required_keys: set[str]) -> dict:
    cleaned = raw_text.strip()
    if cleaned.startswith("\`\`\`json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("\`\`\`"):
        cleaned = cleaned[3:]
    if cleaned.endswith("\`\`\`"):
        cleaned = cleaned[:-3]
    obj = json.loads(cleaned.strip())
    if not required_keys.issubset(obj.keys()):
        raise ValueError(f"Missing keys: {required_keys - obj.keys()}")
    return obj
\`\`\`
   - **幂等性实操模式（Idempotency Key）**：每次外发 API 或处理 Webhook 时附带 \`idempotency_key = f"{ticket_id}:{prompt_version}"\`，确保重复推送或重试时**不会重复扣费或重复建单**。
   - 👉 **面试官追问模拟**：*"What happens if you don't enforce idempotency keys on webhook retries?"*
2. **SQL（40m）**：综合写一条 \`CTE + ROW_NUMBER()\` 查询（去重后统计每个客户最近一次工单状态）。
3. **英文复盘（20m）**：*"To make retries and webhooks safe, I enforce idempotency keys and strip markdown fences before validating required JSON schema fields."*

- **🧩 Bomie 实战英文表达**：*"Because LLMs occasionally wrap Bomie's compliance JSON in markdown fences, we strip fences before schema validation—and attach \`idempotency_key = f'{ticket_id}:{prompt_version}'\` so duplicate webhooks never double-publish a campaign."*
- **🏭 工业级 FDE/FDPM 场景**：*"For tool-calling agents at Sierra or Stripe, idempotency keys on every write-path API call are mandatory so LLM retry loops never charge a customer twice or trigger duplicate CRM tickets."*
- **🧩 Bomie 映射**：LLM 预检返回合规 JSON；Webhook 多次推送 Campaign 状态变更时防止重复创建记录。
- **⚠️ 坑点**：大模型经常自作聪明在 JSON 外包一层 \`\`\`json ... \`\`\`，直接 \`json.loads\` 必挂。
- **🕒 降级预案**：Schema 只用手写 \`required_keys\` 校验，不学复杂第三方校验库。

---

## 📖 保姆级精细实操手册（Day 9｜手把手零基础版）

### Step 1｜Python 剥离 Markdown 围栏 + 幂等键实操（60m）
新建 \`day06/schema_idempotency_demo.py\`，手敲并运行：
\`\`\`python
import json

def parse_llm_json(raw_text: str, required_keys: set[str]) -> dict:
    cleaned = raw_text.strip()
    if cleaned.startswith("\`\`\`json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("\`\`\`"):
        cleaned = cleaned[3:]
    if cleaned.endswith("\`\`\`"):
        cleaned = cleaned[:-3]
    obj = json.loads(cleaned.strip())
    if not required_keys.issubset(obj.keys()):
        raise ValueError(f"Missing keys: {required_keys - obj.keys()}")
    return obj

dirty_llm_reply = """\`\`\`json
{"is_safe": true, "reason": "compliant"}
\`\`\`"""
print("解析结果:", parse_llm_json(dirty_llm_reply, {"is_safe", "reason"}))

# 幂等键防重演示
processed_keys = set()
def handle_webhook(ticket_id: str, prompt_ver: str):
    idem_key = f"{ticket_id}:{prompt_ver}"
    if idem_key in processed_keys:
        print(f"跳过重复 Webhook: {idem_key}")
        return
    processed_keys.add(idem_key)
    print(f"首次处理成功: {idem_key}")

handle_webhook("T-1001", "v2")
handle_webhook("T-1001", "v2")  # 第二次重复推送会被安全拦截！
\`\`\`

### Step 2｜SQL 综合复习（40m）
在 \`mock_sql_runner.py\` 写一条 \`CTE + ROW_NUMBER()\` 查询，统计每个客户最新工单状态分布。

### ✅ 今日验收 Checkpoint
- [ ] \`parse_llm_json\` 成功剥离围栏并校验必填字段
- [ ] \`handle_webhook\` 第二次调用输出“跳过重复 Webhook”
- [ ] 英文复盘口述流畅`
            ),
            makeSprintLesson(
              'pysql-d10',
              'Day 10 · 手写完整 20 题 Eval Harness 回归评测套件（2h）',
              '打通 Sierra / Anthropic 最看重的回归防线：读取 eval_set.jsonl、算 Pass Rate、延迟与导出 Badcases。',
              `### 🎯 今日目标
完成 \`day06/drill_06_eval_harness.py\`，跑出 v1 → v2 通过率对比与失败用例明细文件。

### 📝 学习内容（120 分钟）
1. **Python（80m）**：
   - 读取 \`data/eval_set.jsonl\` 20 条评测集；
   - 运行 \`predict_v1\`，统计通过率、总耗时，把所有 \`[FAIL]\` 用例写入 \`badcases_v1.json\`；
   - 迭代出 \`predict_v2\`（参考 \`solutions/day06_eval_solution.py\`），验证通过率提升到 **85%–100%**（无回归）。
2. **SQL（20m）**：复习窗口函数去重 + \`CASE WHEN\` 聚合。
3. **英文复盘（20m）**：
> *"I built an eval harness running over JSONL test cases to catch behavioral regressions after prompt changes, instead of relying on cherry-picked manual examples."*

🧠 **Agent 生产级核心边界（面试必考，防踩坑）**：
- **离线 Eval Harness ≠ 线上生产质量**：离线 JSONL 评测只是**回归防线（Regression Guardrail）**，用来保证改 Prompt / 换模型时不退化；它无法替代**线上真实流量抽样 + 人工 SME QA 标注**。两者必须配合：线上 QA 发现的新 Badcase 每周回流进离线 \`eval_set.jsonl\`，形成 Sierra 式的持续飞轮。
- 👉 **面试官追问模拟**：*"If your offline eval harness gets 100% pass-rate, does that guarantee great production agent performance? Why or why not?"*

- **🧩 Bomie 实战英文表达**：*"At Bomie, our 20-case binary JSONL eval harness acts as a regression guardrail before shipping any prompt tweak—while weekly SME reviews of live creator outputs feed new real-world badcases back into the suite."*
- **🏭 工业级 FDE/FDPM 场景**：*"Across OpenAI, Anthropic, and Sierra, teams treat offline evals as CI unit tests for regressions, paired with online human QA sampling to catch distribution shift—closing the production quality flywheel."*
- **🧩 Bomie 映射**：Campaign 预检回归测试套件，直接联动你的 Bomie 双闭环 FDPM 故事！
- **⚠️ 坑点**：离线 Eval 集只能防回归，不能 100% 代表线上真实分布漂移。
- **🕒 降级预案**：测试用例可先跑 10 条，但 Harness 主循环、Pass Rate 统计与 Badcase 输出必须完整。

---

## 📖 保姆级精细实操手册（Day 10｜手把手零基础版）

### Step 1｜Python 20 题 Eval Harness 实操（80m）
1. 打开 \`day06/drill_06_eval_harness.py\`，补全主循环（或者先自己写一遍，再对照 \`solutions/day06_eval_solution.py\`）：
\`\`\`python
import json, time
from pathlib import Path

cases = [json.loads(l) for l in Path("data/eval_set.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]

def predict_v1(text: str) -> tuple[str, str]:
    t = text.lower()
    if "refund" in t or "double charged" in t:
        return "billing_refund", "high"
    return "product_howto", "low"

passed = 0
badcases = []
t0 = time.perf_counter()
for c in cases:
    intent, urg = predict_v1(c["text"])
    if (intent == c["expected_intent"]) and (urg == c["expected_urgency"]):
        passed += 1
    else:
        badcases.append({"id": c["id"], "expected": [c["expected_intent"], c["expected_urgency"]], "got": [intent, urg]})

Path("badcases_v1.json").write_text(json.dumps(badcases, indent=2), encoding="utf-8")
print(f"v1 通过率: {passed}/{len(cases)} ({passed/len(cases)*100:.1f}%), 耗时={(time.perf_counter()-t0)*1000:.2f}ms")
\`\`\`
2. 运行上面代码，再运行满分版 \`python3 solutions/day06_eval_solution.py\`，对比 \`v1 -> v2 (100%)\` 的真实 Delta！

### Step 2｜核心认知复盘（20m）
牢记：**离线 Eval 100% ≠ 线上生产稳**；离线集只是回归防护栏，仍需线上抽样人工 SME QA 并把新 Badcase 每周回流进 \`eval_set.jsonl\`。

### ✅ 今日验收 Checkpoint
- [ ] 生成 \`badcases_v1.json\` 并跑通 \`solutions/day06_eval_solution.py\`
- [ ] 英文口述 Offline Eval vs Online Human QA 的互补关系

### 🖼️ 离线 Eval + 线上 QA 双飞轮闭环（Sierra 核心思想）
\`\`\`text
改 Prompt / 换模型 ──▶ [离线 20题 Eval Harness] ──▶ Pass Rate 没跌？ ──▶ 灰度上线
                             ▲                                               │
                             │ 每周回流新 Badcase                             ▼
                     [SME 人工标注] ◀── 抽样真实对话 ◀────────────── [线上生产流量]
\`\`\`
- **🔗 商业 SQL 实战刷题入口**：[DataLemur (选 Easy/Medium 商业题)](https://datalemur.com/)`
            ),
            makeSprintLesson(
              'pysql-d11',
              'Day 11 · 🛑 架构思考与缓冲日：异步队列、并发与 SQL 综合巩固（2h）',
              '结合 System Design 思考：Eval 系统并发翻 10 倍怎么用队列扛住？巩固 Day 8–10 代码，不堆新语法。',
              `### 🎯 今日目标
消化前三天硬核知识（logging / Schema / 幂等 / Eval）；用架构思维串联工程脚本与 System Design。

### 📝 学习内容（120 分钟）
1. **架构思考与英文表达（50m）**：
   - 思考题：*如果 Bomie 商户同时提交 1,000 个 Campaign 跑 Eval，同步脚本卡死怎么办？*
   - 梳理答案：**API 先收请求入队列（Queue）返回 202 Accepted → Worker 异步消费 + 指数退避调 LLM + 幂等键写库 + Eval Harness 夜间批量回归**。
2. **代码与 SQL 巩固（50m）**：重跑 Day 8–10 脚本，把任何模糊的行用注释用中文写透。
3. **英文复盘（20m）**：用英文写下 5 句上述异步扩容思路。

- **🕒 降级预案**：今天就是缓冲日，如果前几天有欠账，优先用来补齐 Day 9–10。

---

- **🧩 Bomie 实战英文表达**：*"When 1,000 Bomie merchants submit campaigns simultaneously, synchronous scripts time out. Returning \`202 Accepted\` and offloading work to an async queue with backoff, jitter, and idempotency keys keeps the UX snappy."*
- **🏭 工业级 FDE/FDPM 场景**：*"In enterprise AI SaaS, decoupling ingestion (\`202 Accepted\`) from async worker execution—and running heavy eval suites as nightly batch jobs—is how FDPMs scale from a 5-user pilot to full enterprise concurrency."*

---

## 📖 保姆级精细实操手册（Day 11｜缓冲与架构思考日）

### Step 1｜白板画图 + 英文口述练习（50m）
不写复杂新代码，在纸上画出 **1,000 商户并发提交时的异步架构**：
\`Client -> FastAPI (202 Accepted) -> Queue (Redis/SQS) -> Worker (Backoff + Jitter + Idempotency Key) -> DB -> Nightly Eval Harness\`

对着下面英文提示词大声说 2 遍：
> *"If 1,000 merchants submit campaigns simultaneously, a synchronous script will time out. So I decouple ingestion from execution: the API returns \`202 Accepted\` immediately and pushes jobs onto a queue. Background workers consume at a controlled rate with exponential backoff, jitter, and idempotency keys."*

### Step 2｜查漏补缺与代码注释（50m）
把 Day 8–10 的脚本全部重跑一遍，在每一段核心逻辑上面补上自己的中文注释。

### ✅ 今日验收 Checkpoint
- [ ] 能不看稿画出并发异步处理流程图并用英文讲通
- [ ] Day 8–10 所有脚本无报错跑通`
            ),
            makeSprintLesson(
              'pysql-d12',
              'Day 12 · 综合端到端实战：读取 → 清洗 → 死信 → 对账 → Eval（2h）',
              '不复制粘贴，把前 11 天的全部零件组装成一条完整的端到端数据与评测流水线。',
              `### 🎯 今日目标
独立写出一条完整的端到端脚本（复用 \`tickets_dirty.json\` + \`eval_set.jsonl\`）。

### 📝 学习内容（120 分钟）
1. **Python（80m）**：新建 \`day07/e2e_pipeline.py\`，串联 5 步：
   1) \`logging\` 初始化 + 读取 \`tickets_dirty.json\`；
   2) \`try/except\` 清洗并把坏数据隔离进死信列表；
   3) \`set\` 对账找出孤儿 \`customer_id\`；
   4) 调带重试的分类器（含 Markdown 围栏剥离）；
   5) 对 \`eval_set.jsonl\` 跑回归评测并输出总报告 JSON。
2. **SQL（20m）**：写一条完整 \`CTE + ROW_NUMBER() + LEFT JOIN\` 业务统计查询。
3. **英文复盘（20m）**：练习串讲这 5 步流水线的设计动机。

- **🕒 降级预案**：优先把可复用的 \`parse_positive_int\` / \`parse_llm_json\` 拆成独立模块并 \`import\` 进来（体现代码模块化思维），再亲手串通 5 步主流程。

---

- **🧩 Bomie 实战英文表达**：*"Connecting ingestion, dead-letter isolation, set reconciliation, fence-stripped LLM calls, and eval reporting into one modular pipeline mirrors how we standardized Bomie's 'deployment-path-as-a-product' workflow."*
- **🏭 工业级 FDE/FDPM 场景**：*"Top FDEs avoid monolithic scripts: they modularize reusable sanitization and JSON-parsing helpers via clean imports, making field prototypes easy to hand off to core platform engineering."*

---

## 📖 保姆级精细实操手册（Day 12｜端到端 5 步流水线实战）

### Step 1｜新建 \`day07/e2e_pipeline.py\` 串联全流程（80m）
把前 11 天学过的所有模块串进一个脚本里直接运行：
1. \`logging.basicConfig(...)\` 初始化日志；
2. 读取 \`data/tickets_dirty.json\`，用 \`parse_positive_int\` 清洗并把坏数据隔离进 \`bad_rows\`；
3. 用 \`set\` 对比 \`{C-01..C-06}\` 与清洗后工单的 \`customer_id\`，打印静默客户与孤儿账号；
4. 对清洗后的工单跑带重试与 \`parse_llm_json\` 剥壳的分类器；
5. 读取 \`data/eval_set.jsonl\` 跑回归评测并把总结报告写入 \`e2e_report.json\`。

### Step 2｜SQL 综合大查询（20m）
在 \`mock_sql_runner.py\` 手写 \`CTE (去重) + LEFT JOIN customers + GROUP BY tier\` 统计各层级平均耗时与失败率（带 \`NULLIF\`）。

### ✅ 今日验收 Checkpoint
- [ ] \`python3 day07/e2e_pipeline.py\` 一键跑通并产出 \`e2e_report.json\`
- [ ] 综合 SQL 一次跑通`
            ),
            makeSprintLesson(
              'pysql-d13',
              'Day 13 · 闭卷双料 Mock + GitHub 作品集打包整理（2h）',
              '限时闭卷写完清洗/对账/SQL 查询，并整理成带专业 README（含选型权衡）的 GitHub 迷你作品集。',
              `### 🎯 今日目标
完成闭卷 Mock，并产出一份可放进简历与面试展示的 GitHub 小型 Eval-Harness 项目。

### 📝 学习内容（120 分钟）
1. **闭卷 Mock（60m）**：
   - Python（40m）：闭卷完成 \`day07/final_mock.py\`（读脏 JSON → 清洗 → Counter 统计 Top 3），报错时冷静读 Traceback 定位；
   - SQL（20m）：闭卷写出 \`CTE + ROW_NUMBER 去重 + LEFT JOIN\` 统计各层级平均耗时。
2. **GitHub 作品集打包（40m，突出 FDPM 业务视角而非纯 SDE）**：
   - **README 第一部分：Business & Product Motivation（放最前面）**：写清模拟 Bomie 异构商户 Agent 部署校验的业务动机——*如何在不产生回归的前提下验证 Prompt 变更、隔离脏输入、并在上线前审计客户数据质量*；
   - **附一张 GitHub 原生可渲染的 Mermaid 架构图**（面试投屏杀器）：
\`\`\`mermaid
flowchart LR
    A[Dirty JSON] --> B[Dead-Letter Quarantine]
    B --> C[LLM API + Backoff/Jitter + Fence Strip]
    C --> D[SQL Dedup ROW_NUMBER]
    D --> E[20-Case Eval Harness]
\`\`\`
   - **README 第二部分：Technical Implementation**：再简述各模块作用与选型权衡。
   - **💡 诚实包装与口头区分**：明确写出 *"This is a defensive pipeline prototype built to validate Bomie-style agent workflows"*，强调它是**训练模拟作品集**而非 Bomie 线上生产代码，切勿夸大成千万级高并发系统。
   - 👉 **面试官追问模拟**：*"What product problem were you trying to solve when building this eval harness project?"*
3. **英文复盘（20m）**：练习用 60 秒向面试官介绍这个 GitHub 小项目。

- **⚠️ 坑点**：GitHub 仓库里只能放沙盒脱敏数据，绝不上传真实客户数据或 API Key！
- **🕒 降级预案**：至少完成闭卷 Mock 并保存本地规范版 \`README.md\`。

---

- **🧩 Bomie 实战英文表达**：*"In my GitHub portfolio README, I lead with the business motivation—validating heterogeneous merchant agent prompts safely—and explicitly frame it as a Bomie-style simulation prototype rather than live production code."*
- **🏭 工业级 FDE/FDPM 场景**：*"When presenting technical work as an FDPM, framing architecture diagrams (\`Mermaid\`) around product risk, blast radius, and time-to-value—not just libraries—immediately sets you apart from junior SDEs."*

---

## 📖 保姆级精细实操手册（Day 13｜闭卷 Mock + GitHub 作品集打包）

### Step 1｜闭卷双料 Mock（60m）
1. **Python（40m）**：不看笔记新建 \`day07/final_mock.py\`，完成：读 \`data/tickets_dirty.json\` → 隔离缺 \`customer_id\` 或 \`latency_ms <= 0\` 的行 → 用 \`Counter\` 统计有效工单的 \`channel\` Top 3。
2. **SQL（20m）**：在 \`mock_sql_runner.py\` 闭卷写完 \`CTE + ROW_NUMBER()\` 去重 + \`LEFT JOIN customers\` 按 \`tier\` 统计工单数。

### Step 2｜GitHub 仓库 \`README.md\` 黄金结构（40m）
1. **Business & Product Motivation**（放最前面：解释你如何为了解决 Bomie-style 商户 Agent 回归风险与脏数据问题而构建此防御性原型）；
2. **Mermaid 架构图**（使用 \`flowchart LR\`）；
3. **Technical Trade-offs**（为什么用死信隔离、为什么用 Jitter、为什么离线 Eval 还要配线上 QA）；
4. **⚠️ 诚实声明**：明确标注此仓库使用沙盒脱敏数据，是探索 FDPM 工作流构建的模拟原型，非 Bomie 线上生产代码。

### ✅ 今日验收 Checkpoint
- [ ] 闭卷 Mock 独立完成（报错能靠 Traceback 最后一行自己修好）
- [ ] \`README.md\` 已写完并检查无真实 Key / 无真实客户数据`
            ),
            makeSprintLesson(
              'pysql-d14',
              'Day 14 · 全套复盘 + 全真模拟面试 & 2 分钟英文 Walkthrough（2h）',
              '打通脚本、技术权衡与 Bomie 双闭环故事；完成全真模拟问答并定稿个人速查小抄。',
              `### 🎯 今日目标
完成全套复盘，做到能不假思索回答高频技术追问，并用 2 分钟英文流畅完成 Code Walkthrough。

### 📝 学习内容（120 分钟）
1. **全真模拟面试（50m）**：回答两道核心串联题：
   - **Q1**：*"Walk me through how you would build an eval harness for merchant agent campaign submissions—and what happens when the API rate-limits or incoming data is dirty?"*
   - **Q2（Bomie 双闭环联动）**：*"Imagine you are deploying an agent workflow for heterogeneous enterprise customers (like Bomie's coffee-shop / beauty-salon merchants). How do you combine this eval-harness approach with your two-loop deployment-path-as-a-product delivery pipeline?"*
   - **Q3（FDPM 危机沟通双线应答）**：*"Your Python script crashed in a client's environment. How do you communicate this to the non-technical client vs. the engineering team?"*
     - **对非技术客户**：*"We hit a temporary sync issue, but our safety check stopped bad data from corrupting your records. We are fixing it now."*
     - **对工程团队**：直接交出精确的 \`Traceback\` 日志、触发崩溃的原始 \`input payload\`、以及你定位到的具体行号假设。
2. **2 分钟英文 Code Walkthrough 终极模板（含业务 Impact）**：
> *"I'm not a full-time backend engineer, but I build defensive Python and SQL pipelines to validate agent deployments.*
>
> *First, I treat incoming enterprise JSON as untrusted—normalizing types, checking \`is None\` instead of falsy zero, and quarantining malformed rows into a dead-letter list with structured \`logging\`.*
>
> *Second, at the LLM boundary, I strip markdown fences, validate required JSON schema fields, enforce idempotency keys, and wrap calls in exponential backoff with jitter—strictly retrying transient 429s and 5xx timeouts while failing fast on 400s or 401s.*
>
> *Finally, I deduplicate event logs in SQL using \`CTE + ROW_NUMBER()\`, audit orphan records with \`LEFT JOIN ... WHERE IS NULL\`, and run a 20-case binary JSONL eval harness. In business terms, this defensive pipeline directly accelerates deployment velocity—cutting creator Time-to-Value by ~30% while keeping production rollouts safe."*
3. **附录：FDPM Python/SQL 高频面试追问 8 题自测（训练后必用英文口述）**：
   1. Why not use bare \`except: pass\`? What bad things could happen?
   2. What risk comes with naive exponential backoff without jitter?
   3. When should you retry an API call, and what errors should you never retry?
   4. 100% pass-rate on offline eval harness: can you trust it for full-production roll-out? Why?
   5. When processing a dataset: would you compute metrics in Python or push work down to SQL?
   6. What is an idempotency key, and why is it critical for webhook / retry scenarios?
   7. How do you avoid a division-by-zero crash when calculating failure-rate percentage in SQL?
   8. How do you diagnose a slow SQL query and handle unexpected \`NULL\`s after a \`LEFT JOIN\`?
4. **14 天后延伸路线定调（30m）**：
   - **主攻 FDPM（已达标！）**：每周刷 2 道 DataLemur Medium SQL + 复习 GitHub 小项目与小抄即可保持最佳手感；
   - **进阶冲刺 FDE**：下一步在 90 天计划中补充真实 Webhook 签名验签、异步任务队列（Celery/BullMQ）与 MCP Server 实战。

---

- **🧩 Bomie 实战英文表达**：*"Combining this defensive pipeline with Bomie's dual-loop deployment model let us scale across 22 heterogeneous stores and 48 creators, cutting creator Time-to-Value by ~30% without sacrificing safety."*
- **🏭 工业级 FDE/FDPM 场景**：*"Whether interviewing for FDPM at Sierra or AI PM at Anthropic, tying Python/SQL defensive rigor directly to business velocity, regression safety, and crisp dual-audience communication is the winning Principal-level narrative."*

---

## 📖 保姆级精细实操手册（Day 14｜终极模拟与结营验收）

### Step 1｜3 道核心模拟面试题口述（50m）
找一个安静房间或对着录音机，逐题口述英文回答：
1. Eval Harness 设计与 429/脏数据处理；
2. Bomie 异构商户双闭环交付故事与 Eval 联动；
3. 生产崩溃时对**非技术客户** vs **工程团队**的双线沟通。

### Step 2｜8 道灵魂拷问英文自测（40m）
把上方附录的 8 道题逐一用英文说出至少 3 句话（重点讲清 **Trade-off 与业务影响**）。

### ✅ 结营总验收 Checkpoint
- [ ] 2 分钟英文 Code Walkthrough 脱稿流畅说出（含 \`TTV -30%\` 业务影响）
- [ ] 8 道追问自测全部过关
- [ ] 明确下阶段节奏：FDPM 每周保持 2 道 DataLemur Medium SQL；冲刺 FDE 再补 Webhook 验签 / 异步队列 / MCP Server


---

## 📚 14 天英文表达总回顾（Bomie 实战 + 工业级 FDE/FDPM 速查总表）

> 面试前 10 分钟快速过一遍这张表，把 14 天的 Python / SQL 实战无缝挂进你的 Bomie 故事与工业级工程话术里：

| 天数与主题 | 🧩 Bomie 实战英文表达 | 🏭 工业级 FDE / FDPM 场景表达 |
|---|---|---|
| **Day 1 · dict.get() & IS NULL** | *"At Bomie, our 22 SMB merchants—from coffee shops to beauty salons—constantly submit incomplete campaign configs. Using \`.get()\` with safe defaults keeps one merchant's missing optional field from crashing our entire pre-check batch."* | *"In enterprise FDE deployments at places like Palantir or Sierra, CRM and ERP payloads suffer from constant schema drift. Defensive \`.get()\` lookups plus \`IS NULL\` SQL checks are how we keep ingestion pipelines resilient on Day 1."* |
| **Day 2 · is None (0 vs Null) & IN/AND** | *"In Bomie's campaign telemetry, a \`0ms\` cache hit is completely valid—while an empty creator script is broken. Checking \`is None\` for numbers and \`.strip()\` for text ensures we never accidentally drop valid zero-latency rows."* | *"At scale, FDEs and AI PMs separate true missing telemetry (\`NULL\`) from valid zeros (\`0\` refunds, \`0ms\` latency, \`0\` escalations) so executive conversion funnels and SLA dashboards don't get silently skewed."* |
| **Day 3 · try/except & GROUP BY** | *"When Bomie ingests merchant budget and duration fields, creators sometimes paste strings like \`'TBD'\` or \`'30s'\`. Catching \`(ValueError, TypeError)\` isolates those rows cleanly without swallowing real code bugs like a \`NameError\`."* | *"In production AI pipelines, catching explicit exception classes—never a bare \`except: pass\`—is non-negotiable for observability, ensuring genuine logic regressions still trigger PagerDuty or Sentry alerts."* |
| **Day 4 · Dead-Letter JSONL & NULLIF** | *"Across Bomie's 48 creators, if 3 out of 100 campaign drafts have malformed JSON, we route those 3 into a dead-letter list with explicit failure reasons so the other 97 still launch on time—cutting creator TTV without sacrificing safety."* | *"In enterprise batch processing (like nightly 10M-row LLM enrichment), dead-letter queues (DLQs) plus \`NULLIF(COUNT(*), 0)\` in SQL prevent a single poison pill or empty cohort from crashing the whole job."* |
| **Day 5 · Set / LEFT JOIN 对账** | *"At Bomie, we reconcile signed merchants against active campaign submitters using Python sets and SQL \`LEFT JOIN ... WHERE IS NULL\`—immediately surfacing silent stores that need CSM onboarding and orphan records from sync bugs."* | *"On Day 1 of any Glean or Palantir deployment, FDEs run \`LEFT JOIN ... WHERE right.id IS NULL\` across identity and document tables to catch permission-sync gaps and orphaned records before users ever touch the AI."* |
| **Day 6 · temp=0.0, 429 vs 400 & CTE** | *"For Bomie's compliance pre-check API, we set \`temperature=0.0\` to minimize variance—while knowing it isn't 100% deterministic—and fail fast on 400/401 payload or auth errors instead of burning token budget on useless retries."* | *"At OpenAI or Anthropic customer deployments, separating retryable \`429/5xx\` faults from non-retryable \`400/401\` errors—and organizing SQL diagnostics with \`CTE\`s—is baseline engineering hygiene."* |
| **Day 7 · Backoff+Jitter & ROW_NUMBER** | *"During Bomie's BFCM burst traffic, naive retries would hammer our vendor API all at once. Adding exponential backoff with random jitter—plus \`ROW_NUMBER()\` dedup on webhook events—keeps the pipeline stable and falls back to human review after 3 tries."* | *"In high-throughput enterprise agents, backoff with jitter prevents thundering-herd outages, while \`ROW_NUMBER() OVER (PARTITION BY id ORDER BY created_at DESC)\` is the universal SQL pattern to snapshot latest state from duplicate webhook streams."* |
| **Day 8 · logging, LAG & Index** | *"In Bomie's merchant rollout, replacing \`print()\` with structured \`logging\` lets us filter warnings and trace exactly which store's campaign failed, while \`LAG()\` in SQL tracks week-over-week creator TTV improvements."* | *"In production FDE/AI PM ops, structured \`INFO/WARNING/ERROR\` logs feed Datadog alerts, and checking \`EXPLAIN QUERY PLAN\` for Full Table Scans is the fastest way to diagnose slow customer analytics queries."* |
| **Day 9 · Fence Strip & Idempotency** | *"Because LLMs occasionally wrap Bomie's compliance JSON in markdown fences, we strip fences before schema validation—and attach \`idempotency_key = f'{ticket_id}:{prompt_version}'\` so duplicate webhooks never double-publish a campaign."* | *"For tool-calling agents at Sierra or Stripe, idempotency keys on every write-path API call are mandatory so LLM retry loops never charge a customer twice or trigger duplicate CRM tickets."* |
| **Day 10 · Offline Eval vs Online QA** | *"At Bomie, our 20-case binary JSONL eval harness acts as a regression guardrail before shipping any prompt tweak—while weekly SME reviews of live creator outputs feed new real-world badcases back into the suite."* | *"Across OpenAI, Anthropic, and Sierra, teams treat offline evals as CI unit tests for regressions, paired with online human QA sampling to catch distribution shift—closing the production quality flywheel."* |
| **Day 11 · Async Queue (202 Accepted)** | *"When 1,000 Bomie merchants submit campaigns simultaneously, synchronous scripts time out. Returning \`202 Accepted\` and offloading work to an async queue with backoff, jitter, and idempotency keys keeps the UX snappy."* | *"In enterprise AI SaaS, decoupling ingestion (\`202 Accepted\`) from async worker execution—and running heavy eval suites as nightly batch jobs—is how FDPMs scale from a 5-user pilot to full enterprise concurrency."* |
| **Day 12 · Modular E2E Pipeline** | *"Connecting ingestion, dead-letter isolation, set reconciliation, fence-stripped LLM calls, and eval reporting into one modular pipeline mirrors how we standardized Bomie's 'deployment-path-as-a-product' workflow."* | *"Top FDEs avoid monolithic scripts: they modularize reusable sanitization and JSON-parsing helpers via clean imports, making field prototypes easy to hand off to core platform engineering."* |
| **Day 13 · FDPM GitHub README** | *"In my GitHub portfolio README, I lead with the business motivation—validating heterogeneous merchant agent prompts safely—and explicitly frame it as a Bomie-style simulation prototype rather than live production code."* | *"When presenting technical work as an FDPM, framing architecture diagrams (\`Mermaid\`) around product risk, blast radius, and time-to-value—not just libraries—immediately sets you apart from junior SDEs."* |
| **Day 14 · Dual-Loop Walkthrough** | *"Combining this defensive pipeline with Bomie's dual-loop deployment model let us scale across 22 heterogeneous stores and 48 creators, cutting creator Time-to-Value by ~30% without sacrificing safety."* | *"Whether interviewing for FDPM at Sierra or AI PM at Anthropic, tying Python/SQL defensive rigor directly to business velocity, regression safety, and crisp dual-audience communication is the winning Principal-level narrative."* |`
            ),
          ],
        },
      ],
    },
  ],
  published: true,
  updatedAt: '2026-12-06T23:05:00Z',
};
