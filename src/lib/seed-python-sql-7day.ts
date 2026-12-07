import { DEFAULT_HERO_STYLE, DEFAULT_MODULE_STYLE, DEFAULT_SUBSECTION_STYLE } from './typography';
import { CourseSyllabus } from './types';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatInline(s: string): string {
  let out = escapeHtml(s);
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
      const items: string[] = [];
      while (i < n && /^\d+\. /.test(lines[i].trim())) {
        items.push(
          `<li style="margin:4px 0;">${formatInline(lines[i].trim().replace(/^\d+\. /, ''))}</li>`
        );
        i += 1;
      }
      out.push(
        `<ol style="margin:8px 0;padding-left:22px;list-style:decimal;line-height:1.65;">${items.join('')}</ol>`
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

## 📖 保姆级新手总前置（标准版 2h / 完整版 3.5h 双模式）

| 执行模式 | 每日耗时 | 适用场景 | 执行策略 |
|---|---|---|---|
| **标准版** | **2 小时** | 工作日时间紧张 | 最小生存集：核心代码 + 核心 SQL + 英文复盘，跳过 🧪 刻意踩坑练习 |
| **完整版** | **3–3.5 小时** | 周末整块时间 / **0 基础优先** | 完整分步实操 + 🧪 刻意踩坑练习（亲手制造并读懂报错）+ 验收 Checkpoint |

### 新手必守 5 条保姆级铁律
1. **优先手敲代码**：可以对照抄，但不要全盘 Ctrl+C/V。手敲才能记住缩进和冒号。
2. **遇到报错只看最后一行**：前面整屏红色只是调用栈，**最后一行才是根因**（如 \`KeyError: 'status'\`）。
3. **固定沙盒目录**：终端务必先 \`cd /Users/chenxingwang/.gemini/antigravity/scratch/fde-7day-sprint\`，否则会报 \`FileNotFoundError\`。
4. **不做完 ✅ Checkpoint 不进入下一天**。
5. **定位边界**：GitHub 作品集是 **Bomie-style 模拟原型**，面试口头必须说明它不是 Bomie 线上生产代码。`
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
| **idempotency** | 幂等性 | *"Retries and webhooks must be idempotent so we don't double-charge or duplicate tickets."* |`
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

- **🧩 Bomie 映射**：读取创作者 Campaign 配置；筛选缺失商户 ID 的异常记录。
- **⚠️ 坑点**：SQL 判断空值**必须写 \`IS NULL\`，绝不能写 \`= NULL\`**。
- **🕒 降级预案**：时间不够时 SQLBolt 只做 Lesson 1–2，死保 Python 全部练习。

---

## 📖 保姆级精细实操手册（Day 1）

- **大白话理解**：列表 \`[]\` 就像一排抽屉，字典 \`{}\` 就像贴了标签的档案袋；FDE 每天的工作就是从一堆档案袋里安全地抽出数据。
- **⏱ 双模式时长**：标准版 2h（Python 70m / SQL 40m / 英文 10m）｜完整版 3h20m（Python 120m / SQL 70m / 英文 10m / 复盘 20m）

### 🧪【完整版专属｜刻意踩坑练习】
1. 在 \`day01/drill_01_python.py\` 末尾故意加上一行坏代码：\`print(tickets[0]["missing_field"])\`
2. 运行 \`python3 day01/drill_01_python.py\`，观察终端最后一行报错：\`KeyError: 'missing_field'\`。
3. **理解根因后务必删除这一行坏代码并保存**。

### ⚠️ 今日高频报错排查清单
1. \`FileNotFoundError\`：终端未进入 \`fde-7day-sprint\` 根目录。
2. \`IndentationError / SyntaxError\`：\`for\` 或 \`if\` 下一行必须缩进 4 个空格，且行尾别漏冒号 \`:\`。
3. SQL 返回空结果：把 \`IS NULL\` 误写成了 \`= NULL\`。

### ✅ 今日验收 Checkpoint
- [ ] \`day01/drill_01_python.py\` 运行成功，输出与预期一致
- [ ] 【完整版】亲手制造 \`KeyError\` 并读懂最后一行报错
- [ ] 能口述 \`.get()\` 与 \`[]\` 在处理商户脏 JSON 时的业务风险差异
- [ ] SQL \`IS NULL\` 查询跑通 + 英文复盘大声朗读 3 遍`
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

- **🧩 Bomie 映射**：识别创作者提交脚本中的空文本、缺失 \`merchant_id\` 的脏记录。
- **⚠️ 坑点**：\`0\` 在 \`if latency:\` 会被误判成缺失，业务数值一定要用 \`is None\`。
- **🕒 降级预案**：SQLBolt 可减半，保留本地 \`tickets\` 多条件查询。

---

## 📖 保姆级精细实操手册（Day 2）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### 🧪【完整版专属｜刻意踩坑练习】
在 \`day01/drill_01_python.py\` 末尾临时运行下面 5 行，亲眼看清 \`0\` 的陷阱：
\`\`\`python
latency = 0
if not latency:
    print("错误写法：把合法 0ms 当成了缺失！")
if latency is None:
    print("正确写法：只有真正的 None 才算缺失")
\`\`\`
观察输出后删除测试片段。

### ⚠️ 今日高频报错排查清单
1. **数值误判**：业务数值字段（耗时、金额、数量）误用 \`if not val\`，导致合法 \`0\` 被当成脏数据丢弃。
2. **SQL 引号不配对**：\`IN ('failed', 'open')\` 必须用英文单引号。

### ✅ 今日验收 Checkpoint
- [ ] 分清 \`val is None\`（数值判空）与 \`not str(text).strip()\`（文本判空）
- [ ] SQL \`IN\` + \`AND\` 查询在 \`mock_sql_runner.py\` 跑通
- [ ] 英文复盘句子流利口述`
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

- **🧩 Bomie 映射**：清洗创作者上传的脏数值；统计不同商户类目 Campaign 平均耗时。
- **⚠️ 坑点**：禁止写裸 \`except:\` 吞掉所有报错（包括拼写错误 \`NameError\`）。
- **🕒 降级预案**：减少 SQLBolt 习题，保证跑通本地 \`GROUP BY\`。

---

## 📖 保姆级精细实操手册（Day 3）

- **大白话理解**：\`try / except\` 就像汽车的安全气囊——先试着开（\`try\`），真撞车了（报错）气囊弹出（\`except\`），单条数据坏了但整车不翻（批量脚本不崩）。
- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### 🧪【完整版专属｜刻意踩坑练习（裸 except 的危害）】
临时写一个反面函数并故意拼错变量名 \`abc\`：
\`\`\`python
def bad_parse(val):
    try:
        return int(val)
    except:  # 危险！会吞掉 NameError
        return None
print(bad_parse(abc))
\`\`\`
运行后你会发现本该报 \`NameError: name 'abc' is not defined\`，却被裸 \`except:\` 静默吞掉了！**确认理解后删除此坏代码**。

### ⚠️ 今日高频报错排查清单
1. 用裸 \`except: pass\` 隐藏了变量拼写错误或真实 Bug。
2. 忘记处理负数或 \`None\` 传入 \`int()\` 时抛出的 \`TypeError\`。

### ✅ 今日验收 Checkpoint
- [ ] \`parse_positive_int\` 运行通过（\`"100"->100\`, \`"abc"->None\`, \`"-50"->None\`）
- [ ] 能口述裸 \`except\` 在生产环境排查时的危害
- [ ] \`GROUP BY\` 统计 SQL 跑通 + 英文复盘口述`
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

- **🧩 Bomie 映射**：把不合格 Campaign 归入死信列表；对执行耗时做 fast/normal/slow 分桶。
- **⚠️ 坑点**：JSONL 文件每行是一个独立 JSON，不能直接整体 \`json.loads(text)\`。
- **🕒 降级预案**：跳过部分 SQLBolt，保住本地 \`CASE WHEN\` 与 \`bad_rows\` 清洗。
- **📆 周末小复盘**：重跑 Day 1–Day 4 全部脚本，主动制造 2 个 Bug 练习看 Traceback。

---

## 📖 保姆级精细实操手册（Day 4）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### 🧪【完整版专属｜刻意踩坑练习（JSONDecodeError 定位）】
复制一份 \`data/eval_set.jsonl\` 为 \`data/eval_broken.jsonl\`，手动删掉第 3 行的一个双引号，用 \`for idx, line in enumerate(lines, 1):\` 逐行 \`json.loads()\`，练习通过行号精准定位坏 JSON！测完删掉副本。

### ⚠️ 今日高频报错排查清单
1. 把 \`.jsonl\` 文件直接整体丢进 \`json.loads()\`，导致 \`Extra data\` 报错（必须 \`.splitlines()\` 逐行解析）。
2. SQL 算失败率忘记写 \`NULLIF(COUNT(*), 0)\`，遇到空数据集触发除零崩溃。

### ✅ 今日验收 Checkpoint
- [ ] \`day02/drill_02_dirty_json.py\` 成功输出 7 条干净记录与 3 条死信隔离记录
- [ ] \`CASE WHEN\` + \`HAVING\` + \`NULLIF\` SQL 跑通
- [ ] 【周末小复盘】重跑 Day 1–4 全部脚本，主动造 2 个错看 Traceback`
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

- **🧩 Bomie 映射**：对账“已签约商户” vs “实际提交 Campaign 商户”，揪出静默客户与孤儿数据。
- **⚠️ 坑点**：\`LEFT JOIN\` 判断右表无匹配只能写 \`WHERE right.id IS NULL\`，不能放 \`ON\` 条件里。
- **🕒 降级预案**：**今日内容全为核心必考，尽量不删减！**

---

## 📖 保姆级精细实操手册（Day 5）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m（今日为 FDPM 核心必考，标准版也不建议删减）

### ⚠️ 今日高频报错排查清单
1. **\`LEFT JOIN\` 条件放错位置**：把 \`t.ticket_id IS NULL\` 写进了 \`ON ... AND\` 里而不是 \`WHERE\` 里，导致右表没匹配上的行没被过滤出来。
2. **混淆 \`set\` 差集方向**：\`signed - active\` 是静默客户，\`active - signed\` 才是孤儿账号。

### ✅ 今日验收 Checkpoint
- [ ] \`day03/drill_03_sets_counter.py\` 输出 \`'C-06'\`、\`'C-99'\` 与 Top 2 报错
- [ ] 两条 \`LEFT JOIN ... WHERE IS NULL\` SQL 在 \`fde_practice.db\` 跑通
- [ ] 能流利回答：大数据集为什么下推给 SQL 而不是拉进 Python`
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

- **🧩 Bomie 映射**：调用 LLM 预检 API 检测违规词；分层统计不同等级商户 Campaign 失败率。
- **⚠️ 坑点**：对 \`400/401\` 无脑重试会浪费额度甚至触发封号；大表场景下多个 CTE 可能带来物化开销。
- **🕒 降级预案**：\`FastAPI\` 示例只看懂路由概念，**不做编码练习**。

---

## 📖 保姆级精细实操手册（Day 6）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### ⚠️ 今日高频报错排查清单
1. **对 \`400 / 401\` 错误无脑重试**：入参错或 API Key 错，重试 100 次还是错，只会白烧额度甚至触发封号。
2. **迷信 \`temperature=0.0\`**：记住模型版本升级或底层浮点调度仍可能带来极小概率波动，必须靠 Day 10 的回归 Eval 兜底。

### ✅ 今日验收 Checkpoint
- [ ] 看懂 LLM Payload 结构并能默写 \`temperature=0.0\` 的局限性
- [ ] 默写可重试（\`429/502/503/Timeout\`）与禁止重试（\`400/401/403/404\`）状态码
- [ ] \`CTE + NULLIF\` 失败率 SQL 跑通 + 英文复盘口述`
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

- **🧩 Bomie 映射**：预检服务限流自动退避；达人多次提交视频版本时只取最新版。
- **⚠️ 坑点**：去重必须用窗口函数 \`ROW_NUMBER\`，不能用 \`GROUP BY\`（拿不到完整最新行字段）。
- **🕒 降级预案**：今日 \`ROW_NUMBER\` 必须掌握，其他窗口函数留到 Day 8。
- **📆 半程周末复盘**：重跑 Day 1–Day 7 所有 \`drill_*.py\`，整理自己的 Bug 错题本。

---

## 📖 保姆级精细实操手册（Day 7）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### ⚠️ 今日高频报错排查清单
1. **事件流去重误用 \`GROUP BY\`**：\`GROUP BY\` 拿不到整行最新的 \`status\` 和其他上下文字段，去重必须用 \`ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ... DESC)\`。
2. **忘记 Jitter 风险**：知道单纯 \`delay *= 2\` 在高并发下会引发 **Thundering Herd（惊群效应）**。

### ✅ 今日验收 Checkpoint
- [ ] \`day05/drill_05_retry_timeout.py\` 跑通退避并输出 \`FALLBACK: queued_for_human\`
- [ ] \`ROW_NUMBER()\` 去重 SQL 在 \`fde_practice.db\` 跑通（\`T-1001\` 只保留 \`resolved\`）
- [ ] 【半程周末复盘】重跑 Day 1–7 全部脚本，整理好自己的 Bug 错题本`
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

- **🧩 Bomie 映射**：对比商户相邻两次 Campaign 耗时/预算变化；把清洗日志接入告警看板。
- **🕒 降级预案**：\`LAG\` 可选学，\`logging\` 概念看懂并跑通示例即可。

---

## 📖 保姆级精细实操手册（Day 8）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### ⚠️ 今日高频报错排查清单
1. 生产/排查脚本满屏 \`print()\`，没有时间戳和级别过滤，出事无法回溯。
2. 混淆 \`RANK\`（并列跳号 \`1,1,3\`）与 \`DENSE_RANK\`（并列不跳号 \`1,1,2\`）。

### ✅ 今日验收 Checkpoint
- [ ] 运行带 \`INFO / WARNING / ERROR\` 的 \`logging\` 脚本
- [ ] 在 \`orders\` 表跑通 \`LAG()\` 环比变化 SQL
- [ ] 能用英文说出慢查询第一反应：\`EXPLAIN QUERY PLAN\` + 复合索引`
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

- **🧩 Bomie 映射**：LLM 预检返回合规 JSON；Webhook 多次推送 Campaign 状态变更时防止重复创建记录。
- **⚠️ 坑点**：大模型经常自作聪明在 JSON 外包一层 \`\`\`json ... \`\`\`，直接 \`json.loads\` 必挂。
- **🕒 降级预案**：Schema 只用手写 \`required_keys\` 校验，不学复杂第三方校验库。

---

## 📖 保姆级精细实操手册（Day 9）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### ⚠️ 今日高频报错排查清单
1. 直接对带 \`\`\`\` \`\`\`json \`\`\`\` 包裹的模型输出调 \`json.loads()\`，触发 \`JSONDecodeError\`。
2. Webhook 重试未携带 \`idempotency_key\`，导致同一工单被重复创建或重复扣费。

### ✅ 今日验收 Checkpoint
- [ ] \`parse_llm_json\` 成功剥离 Markdown 围栏并校验必填字段
- [ ] 口述 \`idempotency_key = f"{ticket_id}:{prompt_version}"\` 的业务防重价值
- [ ] 综合 \`CTE + ROW_NUMBER()\` SQL 跑通`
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

- **🧩 Bomie 映射**：Campaign 预检回归测试套件，直接联动你的 Bomie 双闭环 FDPM 故事！
- **⚠️ 坑点**：离线 Eval 集只能防回归，不能 100% 代表线上真实分布漂移。
- **🕒 降级预案**：测试用例可先跑 10 条，但 Harness 主循环、Pass Rate 统计与 Badcase 输出必须完整。

---

## 📖 保姆级精细实操手册（Day 10）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### ⚠️ 今日高频报错排查清单
1. **致命认知误区**：把离线 Eval \`100%\` 通过率等同于线上生产质量（正确认知：离线 Eval = 回归防护栏；线上 SME 抽样 QA = 发现新分布漂移并每周回流进 Eval 集）。

### ✅ 今日验收 Checkpoint
- [ ] \`day06/drill_06_eval_harness.py\` 成功读取 \`eval_set.jsonl\`，计算 Pass Rate 并导出 \`badcases_v1.json\`
- [ ] 迭代 \`predict_v2\` 拉高通过率，拿稳 \`A -> B\` 对比数字
- [ ] 能用英文解释 Offline Eval vs Online Human QA 的互补关系`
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

## 📖 保姆级精细实操手册（Day 11）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### ✅ 今日验收 Checkpoint
- [ ] 完整口述 1,000 个 Campaign 并发涌入时的异步架构（\`202 Accepted\` → Queue → Worker + 退避 + 幂等键 → 夜间 Eval）
- [ ] 重跑 Day 8–10 全部脚本，为模糊行补全中文注释
- [ ] 用英文写下 5 句异步扩容思路（有前几天欠账的优先今日补齐）`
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

## 📖 保姆级精细实操手册（Day 12）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### ⚠️ 今日高频报错排查清单
1. 把所有代码全塞进一个大文件不拆分：记住把 \`parse_positive_int\` / \`parse_llm_json\` 放进工具模块并 \`import\` 复用，体现工程模块化。

### ✅ 今日验收 Checkpoint
- [ ] \`day07/e2e_pipeline.py\` 端到端跑通全部 5 个阶段（读脏数据 → 清洗死信 → Set 对账 → 剥壳分类 → Eval 报告）
- [ ] 手写 \`CTE + ROW_NUMBER() + LEFT JOIN\` 综合 SQL 跑通`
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

## 📖 保姆级精细实操手册（Day 13）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### ⚠️ 今日高频报错排查清单
1. GitHub README 一上来堆砌技术栈像初级 SDE（必须 **Business & Product Motivation** 放最前面）。
2. 忘记声明它是 **Bomie-style 模拟原型**，导致面试官误以为是线上生产代码。
3. 误把真实 API Key 或客户数据传到 GitHub。

### ✅ 今日验收 Checkpoint
- [ ] 闭卷完成 \`day07/final_mock.py\` 与综合 SQL 查询，报错时能靠 Traceback 独立修通
- [ ] README 包含：Business Motivation + Mermaid \`flowchart LR\` + Technical Trade-offs
- [ ] 完成 60 秒英文项目介绍口述`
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

## 📖 保姆级精细实操手册（Day 14）

- **⏱ 双模式时长**：标准版 2h｜完整版 3h20m

### ✅ 结营总验收 Checkpoint
- [ ] 3 道全真模拟面试题（Eval Harness / Bomie 双闭环联动 / 生产崩溃双线沟通）全部英文流畅口述
- [ ] 完整 2 分钟英文 Code Walkthrough 脱稿说出（含 \`TTV -30%\` 业务影响）
- [ ] 附录 8 道英文追问自测题全部口述过关
- [ ] 明确后续路线：主攻 FDPM 已达标，保持每周 2 题 DataLemur；冲刺 FDE 再补 Webhook 验签 / 异步队列 / MCP Server`
            ),
          ],
        },
      ],
    },
  ],
  published: true,
  updatedAt: '2026-12-06T21:40:00Z',
};
