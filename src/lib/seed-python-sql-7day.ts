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
  editionBadge: '7-DAY SPRINT',
  heroTitle: '7天 Python & SQL 零基础 FDE 速成营',
  heroTitleStyle: DEFAULT_HERO_STYLE,
  heroSubtitle:
    '专为 0 基础 PM 转 FDE / FDPM 定制的手把手实战教材：每一课都带完整可运行代码、逐行白话拆解、SQL 示例与结果对照表、面试高频英文术语卡与标准答案。配套本地可运行沙盒 fde-7day-sprint。',
  highlights: [
    '每天 3.5h 拆到分钟：Block 1 Python (105m) + Block 2 SQL (60m) + Block 3 英文复盘 (30m)',
    '手把手代码级教学：每课均附可复制代码块、逐行白话解释、常见报错避坑与完整参考解',
    '融合飞书《Python 代码示例大全》&《Python 术语对照表》FDE 最高频 20% 精华',
    '配套本地工作区 fde-7day-sprint（含 tickets_dirty.json、eval_set.jsonl 与 SQLite 真库）',
  ],
  modules: [
    {
      id: 'pysql-mod-0',
      title: '模块一：Day 0 环境准备 + FDE 必背语法与英文术语精华',
      description: '15 分钟配好零阻力环境，并把《Python 代码示例大全》与《术语对照表》中 FDE 真正会考的 20% 浓缩成随身卡片。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'pysql-sub-0',
          title: '环境准备与 FDE 高频速查资产',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            makeSprintLesson(
              'pysql-d0-setup',
              '00 · 为什么只学 20% 语法 + 15 分钟零阻力本地沙盒启动',
              '明确边界（不刷二叉树/Django），直接用 Cursor + Python3 + SQLite 真库开干。',
              `## 核心战略：用 20% 核心语法覆盖 80% FDE / FDPM 面试与现场交付

> **先吃一颗定心丸**：FDE / FDPM 的 Coding 与数据排查轮，**不考红黑树、不考动态规划、也不考 Django 建站**。面试官真正在桌面上丢给你的，往往是一份脏 JSON / CSV 日志、一个不稳定的 API、以及几张字段混乱的业务表。

### 一、15 分钟极简启动清单（今天就能跑通）
1. **打开本地实战沙盒**：在 Cursor / VS Code 中打开目录：
   \`/Users/chenxingwang/.gemini/antigravity/scratch/fde-7day-sprint\`
2. **确认 Python 环境**：在终端输入下面两行，看到版本号和路径即成功：
\`\`\`bash
cd /Users/chenxingwang/.gemini/antigravity/scratch/fde-7day-sprint
python3 --version
python3 day01/drill_01_python.py
\`\`\`
3. **确认 SQLite 业务真库**：我们已经帮你预建好了 \`data/fde_practice.db\`（含 \`customers\`、\`tickets\`、\`orders\` 三张表，里面故意埋了重复工单、NULL 客户和负数耗时），运行下面命令即可验证：
\`\`\`bash
python3 day07/mock_sql_runner.py
\`\`\`
4. **配套外部练习平台（零安装）**：
   - **Day 1–3**：浏览器打开 **SQLBolt**（互动闯关巩固肌肉记忆）
   - **Day 6**：注册免费 **DataLemur**（专刷 TikTok / Amazon / Stripe 标签的 Easy/Medium 商业 SQL）

---

### 二、0 基础防卡壳 3 条铁律
1. **5 分钟卡壳原则**：报错超过 5 分钟看不懂，把报错最后一行复制给 AI，要求“只解释原因并给思路提示，不直接贴完整答案”。
2. **必须亲手敲一遍**：看懂别人代码 ≠ 会写。哪怕只有 15 行，也要自己新建文件敲一遍、故意改错一次看看报错长什么样。
3. **用 PM 思维降维打击**：写 SQL 前先用中文写清**“分子是什么、分母是什么、按什么粒度去重”**；写 Python Eval 前先定好 **Pass/Fail 口径**——这正是你的主场优势。`
            ),
            makeSprintLesson(
              'pysql-d0-cheatsheet',
              '01 · FDE 高频 Python 代码速查手册（精选自代码示例大全）',
              '从 20 章《Python 代码示例大全》中提炼出 FDE 每天必用的 8 段核心代码模板（含 sqlite3 防注入与 FastAPI）。',
              `## FDE 高频 Python 8 大代码模板（直接收藏复用）

> 《Python 常用代码示例大全》有 20 章（含 NumPy / Matplotlib / scikit-learn 等），速成期**不需要全看**。下面这 8 段代码，覆盖了 FDE 一线交付与面试 90% 的高频动作：

### 1. 基础数据类型与真假判断（第 1 章）
| 类型 | 示例 | 可变性 | FDE 常见用途 |
|---|---|---|---|
| \`int / float\` | \`42, 0.95\` | 不可变 | 计数、耗时毫秒、Eval 通过率 |
| \`str\` | \`"T-1001"\` | 不可变 | 工单文本、Prompt 模板 |
| \`bool\` | \`True / False\` | 不可变 | 校验开关、二元 Eval Pass/Fail |
| \`list\` | \`[1, 2, 3]\` | 可变 | 有序工单列表、Chunk 列表 |
| \`dict\` | \`{"id": "T-1"}\` | 可变 | JSON 对象、配置、分组计数 |
| \`set\` | \`{"C-01", "C-02"}\` | 可变 | 去重、集合差集对账 |

**Python 空值判断铁律**：空字符串 \`""\`、空列表 \`[]\`、空字典 \`{}\`、\`None\` 在 \`if x:\` 里全部为 \`False\`！

### 2. \`pathlib\` + \`json\` 读写文件（第 8 章）
\`\`\`python
import json
from pathlib import Path

# 读取 JSON 文件（推荐永远带 encoding="utf-8"）
data = json.loads(Path("data/tickets_dirty.json").read_text(encoding="utf-8"))

# 读取 JSONL（每行一个 JSON，Eval 集和微调数据集标配）
lines = Path("data/eval_set.jsonl").read_text(encoding="utf-8").splitlines()
cases = [json.loads(line) for line in lines if line.strip()]

# 写入格式化 JSON（ensure_ascii=False 保留中文不乱码）
Path("out.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
\`\`\`

### 3. \`try / except\` 优雅兜底（第 7 章）
\`\`\`python
def safe_int(val, default=0):
    try:
        return int(val)
    except (ValueError, TypeError):
        return default
\`\`\`

### 4. \`collections.Counter\` 与 \`defaultdict\`（第 3 章）
\`\`\`python
from collections import Counter, defaultdict

# 一行统计 Top-K 报错
top_errors = Counter(["429", "502", "429", "timeout"]).most_common(2)

# 按客户分组收集工单（不用先判断 key 是否存在）
grouped = defaultdict(list)
for t in [{"cid": "C1", "id": "T1"}, {"cid": "C1", "id": "T2"}]:
    grouped[t["cid"]].append(t["id"])
\`\`\`

### 5. \`time.perf_counter()\` 精准测延迟（第 9 / 20 章）
\`\`\`python
import time
t0 = time.perf_counter()
# ... 执行模型或检索调用 ...
latency_ms = (time.perf_counter() - t0) * 1000
print(f"耗时: {latency_ms:.1f} ms")
\`\`\`

### 6. \`requests.Session\` + 超时与重试（第 12 章）
\`\`\`python
import requests
session = requests.Session()
resp = session.post("https://api.example.com/v1/chat", json={"q": "hi"}, timeout=10)
resp.raise_for_status()  # 4xx/5xx 直接抛异常，避免静默吞错
data = resp.json()
\`\`\`

### 7. \`sqlite3\` 参数化查询防 SQL 注入（第 13 章）
\`\`\`python
import sqlite3
with sqlite3.connect("data/fde_practice.db") as conn:
    conn.row_factory = sqlite3.Row  # 让每行支持按列名取值 row["company_name"]
    rows = conn.execute("SELECT * FROM customers WHERE tier = ?", ("enterprise",)).fetchall()
\`\`\`
> ⚠️ **面试必考点**：永远用 \`?\` 占位符传参，绝对不要用 f-string 拼接用户输入进 SQL！

### 8. \`FastAPI\` 最小 API 服务（第 18 章）
\`\`\`python
from fastapi import FastAPI
app = FastAPI()

@app.get("/health")
def health():
    return {"status": "ok"}
\`\`\``
            ),
            makeSprintLesson(
              'pysql-d0-glossary',
              '02 · 面试开口必用：Python 高频中英术语卡（精选自术语表）',
              '从《Python 术语对照表》精选 18 个面试官最常问、开口最显专业的英文术语。',
              `## FDE / FDPM 面试高频 Python 英文术语卡（告别中式直译）

> 《Python 术语对照表》包含 489 条 CPython 底层词条；面试时你只需要熟练说出下面这 **18 个高频词**，就能和资深工程师同频对话：

| 英文术语 | 中文 | 面试口语怎么用（一句话加分） |
|---|---|---|
| **dict / mapping** | 字典 / 映射 | *"I store ticket metadata in a Python dict for O(1) lookup."* |
| **list comprehension** | 列表推导式 | *"I filter out malformed records with a clean list comprehension."* |
| **mutable vs immutable** | 可变 vs 不可变 | *"Dict keys must be immutable/hashable—strings or tuples, never lists."* |
| **hashable** | 可哈希 | 同上，\`set\` 元素和 \`dict\` 的 key 必须是 hashable。 |
| **EAFP** | 请求原谅比请求许可容易 | *"Python prefers EAFP—try parsing JSON first and catch JSONDecodeError, rather than checking every edge case upfront."* |
| **LBYL** | 三思而后行 | 与 EAFP 相对（先 \`if\` 检查再执行）。 |
| **traceback** | 栈回溯（报错栈） | *"Let's read the bottom line of the traceback first to pinpoint the KeyError."* |
| **type hint / annotation** | 类型提示 | *"Adding type hints like \`dict[str, Any]\` keeps our API schemas predictable."* |
| **context manager (\`with\`)** | 上下文管理器 | *"I open files and DB connections inside a \`with\` block so resources close safely even if an exception fires."* |
| **virtual environment (\`venv\`)** | 虚拟环境 | *"We isolate dependencies in a venv and pin them in \`requirements.txt\`."* |
| **iterable vs iterator** | 可迭代对象 vs 迭代器 | 文件句柄和生成器是懒加载迭代器，适合流式读几百万行日志不爆内存。 |
| **coroutine / \`awaitable\`** | 协程 / 可等待对象 | *"For I/O-bound LLM API calls, \`asyncio\` coroutines let us run batches concurrently."* |
| **rate limit / backoff** | 限流 / 退避重试 | *"We handle 429s with exponential backoff and jitter."* |
| **docstring** | 文档字符串 | 函数开头三引号说明，MCP Tool 定义尤其依赖清晰的 docstring 给模型看！ |`
            ),
          ],
        },
      ],
    },
    {
      id: 'pysql-mod-1',
      title: '模块二：Day 1–Day 3 基础破冰与脏数据清洗（逐行手把手）',
      description: '从零写出第一行 Python 统计脚本，吃透 try/except 清洗脏 JSON，掌握 SQL 聚合与 LEFT JOIN 查孤儿数据。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'pysql-sub-1',
          title: 'Day 1 – Day 3 详细执行手册与标准答案',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            makeSprintLesson(
              'pysql-d1',
              'Day 1 · Python 字典/循环 + SQL 基础过滤（3.5h 逐分钟教材）',
              '0 基础起步：学会变量、list、dict、.get()、for 循环，以及 SQL SELECT/WHERE/ORDER BY。',
              `## Day 1 学习目标
今天结束时，你能不看提示写出一个**统计客服工单分布的 Python 脚本**，并能在 SQLite 里写出带条件过滤和排序的 SQL。

---

### Block 1 · Python 核心（105 分钟）

#### 1. 必须吃透的 4 个核心语法（45 分钟）
1. **列表 \`list\`**：有序集合，用方括号 \`[]\`，下标从 \`0\` 开始。
\`\`\`python
channels = ["email", "chat", "slack"]
print(channels[0])       # 输出: email
print(channels[-1])      # 输出: slack（-1 表示最后一个）
channels.append("web")   # 末尾追加元素
\`\`\`
2. **字典 \`dict\`**：键值对 \`{key: value}\`，FDE 处理 JSON 全靠它！
\`\`\`python
ticket = {"id": "T-1001", "intent": "refund", "latency_ms": 420}
print(ticket["intent"])            # 直接取值，但如果 key 不存在会报 KeyError 崩溃！
print(ticket.get("owner", "none")) # ✅ 生产推荐：key 不存在时安全返回默认值 "none"
\`\`\`
3. **\`for\` 循环 + \`if/else\` 判断**：
\`\`\`python
for t in tickets:
    if t.get("status") == "open":
        print(f"待处理工单: {t['id']}")
    else:
        print(f"已关闭: {t['id']}")
\`\`\`

#### 2. 今日动手实战：\`day01/drill_01_python.py\`（60 分钟）
打开本地工作区的 \`day01/drill_01_python.py\`，先自己补全两个 TODO，实在卡住再对照下面**逐行参考解**：
\`\`\`python
intent_counts = {}
open_ids = []

for t in tickets:
    # 1. 统计每种 intent 出现次数
    intent = t.get("intent", "unknown")
    intent_counts[intent] = intent_counts.get(intent, 0) + 1

    # 2. 收集所有未关闭工单 id
    if t.get("status") == "open":
        open_ids.append(t["id"])

print("Intent 统计:", intent_counts)  # {'refund': 2, 'bug': 2, 'invoice': 1}
print("未关闭工单:", open_ids)      # ['T-1', 'T-3', 'T-5']
\`\`\`
> 💡 **逐行白话**：\`intent_counts.get(intent, 0) + 1\` 是 Python 面试最高频的一行代码！第一次遇到 \`"refund"\` 时字典里还没有它，\`.get()\` 返回 \`0\`，加 \`1\` 后存进去；第二次遇到返回 \`1\`，加 \`1\` 变成 \`2\`。

---

### Block 2 · SQL 基础过滤（60 分钟）

#### 1. 浏览器闯关（35 分钟）
打开 **SQLBolt** 完成 **Lesson 1–5**，掌握 \`SELECT\`、\`WHERE\`、\`AND / OR / IN\`、\`ORDER BY ... DESC\`、\`LIMIT\`、\`DISTINCT\`。

#### 2. 本地真库实战（25 分钟）
修改 \`day07/mock_sql_runner.py\` 中的 \`query\` 字符串，运行下面查询并观察输出：
\`\`\`sql
-- 找出所有失败(failed)且耗时超过 500ms 的工单，按耗时从高到低排
SELECT ticket_id, customer_id, intent, latency_ms
FROM tickets
WHERE status = 'failed'
  AND latency_ms > 500
ORDER BY latency_ms DESC;
\`\`\`
**预期输出（3 行）**：\`T-1008 (1240ms)\` → \`T-1005 (890ms)\` → \`T-1011 (620ms)\`。

---

### Block 3 · 每日 30 分钟英文复盘
闭眼对着屏幕说一遍：
> *"In Python, I always use \`.get(key, default)\` instead of direct bracket indexing when reading untrusted payloads, so missing fields never crash the pipeline with a KeyError."*`
            ),
            makeSprintLesson(
              'pysql-d2',
              'Day 2 · try/except 脏 JSON 清洗 + SQL 分组聚合（3.5h 逐分钟教材）',
              '学会写 def 函数、try/except 异常处理、读写 json 文件，以及 SQL GROUP BY / HAVING / CASE WHEN。',
              `## Day 2 学习目标
企业现场拿到的数据永远是脏的（缺字段、类型错、\`null\`、负数）。今天学会用 Python 写**防崩清洗函数**，并用 SQL 做**分组聚合与分桶**。

---

### Block 1 · Python 脏数据清洗（105 分钟）

#### 1. 核心语法精讲（40 分钟）
- **函数 \`def\` 与列表推导式**：
\`\`\`python
def is_valid_latency(val) -> bool:
    try:
        return int(val) > 0
    except (ValueError, TypeError):
        return False
\`\`\`
- **为什么需要 \`try / except\`？** 在 \`data/tickets_dirty.json\` 里，\`T-1006\` 的 \`latency_ms\` 是字符串 \`"310"\`（需要 \`int()\` 转数字），而有些脏数据可能是 \`"abc"\` 或 \`None\`，直接 \`int("abc")\` 会让整批任务崩溃！

#### 2. 今日动手实战：\`day02/drill_02_dirty_json.py\`（65 分钟）
先自己写，跑通后再对照下面的**完整参考答案**：
\`\`\`python
import json
from pathlib import Path

raw_path = Path("data/tickets_dirty.json")
tickets = json.loads(raw_path.read_text(encoding="utf-8"))

clean_tickets = []
bad_rows = []

for row in tickets:
    cid = row.get("customer_id")
    text = row.get("text")

    # 校验 customer_id 和 text 是否非空
    if not cid or not text or not str(text).strip():
        bad_rows.append({"ticket_id": row.get("ticket_id"), "reason": "missing_cid_or_text"})
        continue

    # 尝试转换 latency_ms 为正整数
    try:
        latency = int(row.get("latency_ms"))
        if latency <= 0:
            raise ValueError("non-positive latency")
    except (ValueError, TypeError):
        bad_rows.append({"ticket_id": row.get("ticket_id"), "reason": "invalid_latency"})
        continue

    row["latency_ms"] = latency
    clean_tickets.append(row)

print(f"清洗完成：有效 {len(clean_tickets)} 条，脏数据 {len(bad_rows)} 条")
print("脏数据明细:", bad_rows)
\`\`\`
**预期结果**：有效 **7 条**，隔离脏数据 **3 条**（\`T-1003\` 缺 cid/空文本、\`T-1006\` 缺 cid、\`T-1009\` 空文本）。

---

### Block 2 · SQL 分组聚合与分桶（60 分钟）

#### 1. 浏览器闯关（30 分钟）
完成 **SQLBolt Lesson 6–11**，重点区分：
- **\`WHERE\`**：在分组**之前**过滤单行记录
- **\`HAVING\`**：在 \`GROUP BY\` **之后**过滤聚合结果（例如 \`HAVING COUNT(*) >= 2\`）

#### 2. 本地真库实战（30 分钟）
在 \`mock_sql_runner.py\` 运行下面两条典型 FDE 诊断 SQL：
\`\`\`sql
-- 1) 统计每种状态的工单数和平均耗时（过滤掉 latency_ms <= 0 的脏行）
SELECT
    status,
    COUNT(*) AS ticket_cnt,
    ROUND(AVG(latency_ms), 1) AS avg_latency_ms
FROM tickets
WHERE latency_ms > 0
GROUP BY status;

-- 2) 用 CASE WHEN 把耗时分桶：fast (<300ms), normal (300-800ms), slow (>800ms)
SELECT
    CASE
        WHEN latency_ms < 300 THEN 'fast'
        WHEN latency_ms <= 800 THEN 'normal'
        ELSE 'slow'
    END AS speed_bucket,
    COUNT(*) AS cnt
FROM tickets
WHERE latency_ms > 0
GROUP BY speed_bucket;
\`\`\`

---

### Block 3 · 每日 30 分钟英文复盘
> *"I quarantine malformed records into a dead-letter list with explicit failure reasons instead of letting one poison row crash the ingestion batch."*`
            ),
            makeSprintLesson(
              'pysql-d3',
              'Day 3 · Counter/Set 对账 + SQL LEFT JOIN 查孤儿记录（3.5h 逐分钟教材）',
              '用 Set 与 Counter 秒杀 80% 面试数据结构题；用 LEFT JOIN 找出未建档客户与异常孤儿工单。',
              `## Day 3 学习目标
FDE 进客户现场第一天，最常干的事就是**对账（Reconciliation）**：CRM 表里有 100 个客户，工单表里为什么冒出了 \`C-99\`？哪几个付费大客户上线一个月零工单？今天用 **Python Set** 和 **SQL LEFT JOIN** 同步解决！

---

### Block 1 · Python \`set\` 与 \`Counter\`（105 分钟）

#### 1. 核心语法（40 分钟）
- **集合 \`set\` 运算（O(1) 查找与对账神器）**：
  - \`A - B\`：在 A 但不在 B 里
  - \`A & B\`：A 和 B 的交集
  - \`A | B\`：A 和 B 的并集
- **\`Counter\` 计数器**：\`Counter(items).most_common(n)\` 直接输出频次 Top N。

#### 2. 今日动手实战：\`day03/drill_03_sets_counter.py\`（65 分钟）
完整参考解：
\`\`\`python
from collections import Counter

all_enterprise_customers = {"C-01", "C-02", "C-03", "C-04", "C-06"}
active_ticket_customers = {"C-01", "C-02", "C-03", "C-04", "C-99"}

# 1a) 签了约但从没提过工单的客户（可能需要 CSM 主动回访防流失）
silent_customers = all_enterprise_customers - active_ticket_customers
print("Silent 客户:", silent_customers)  # {'C-06'}

# 1b) 提了工单但不在企业名单里的孤儿账号（脏数据 / 同步延迟）
orphan_accounts = active_ticket_customers - all_enterprise_customers
print("Orphan 账号:", orphan_accounts)   # {'C-99'}

# 2) Top 2 报错类型
error_logs = ["429_rate_limit", "502_bad_gateway", "429_rate_limit", "timeout", "429_rate_limit", "502_bad_gateway"]
print("Top 2 报错:", Counter(error_logs).most_common(2))
# [('429_rate_limit', 3), ('502_bad_gateway', 2)]
\`\`\`

---

### Block 2 · SQL 多表 \`LEFT JOIN\` 查孤儿数据（60 分钟）

> **面试必考黄金口诀**：\`A LEFT JOIN B ON ... WHERE B.id IS NULL\` = **“找出 A 表有、但 B 表完全匹配不上的所有记录”**！

在 \`mock_sql_runner.py\` 跑通这两条真库查询：
\`\`\`sql
-- 1) 找出签约了但零工单的 Ghost 客户（预期输出：C-06 GhostCorp）
SELECT c.customer_id, c.company_name, c.tier
FROM customers c
LEFT JOIN tickets t ON c.customer_id = t.customer_id
WHERE t.ticket_id IS NULL;

-- 2) 找出 tickets 表里关联不到 customers 的脏工单（预期输出：T-1003 NULL, T-1011 C-99）
SELECT t.ticket_id, t.customer_id, t.status
FROM tickets t
LEFT JOIN customers c ON t.customer_id = c.customer_id
WHERE c.customer_id IS NULL;
\`\`\`

---

### Block 3 · 每日 30 分钟英文复盘
> *"To audit data integrity on Day 1, I run a \`LEFT JOIN ... WHERE right.id IS NULL\` to surface orphan tickets and silent accounts—and mirror that exact set-difference check in Python during ingestion."*`
            ),
          ],
        },
      ],
    },
    {
      id: 'pysql-mod-2',
      title: '模块三：Day 4–Day 7 LLM API、窗口函数、Eval 与 Mock（逐行手把手）',
      description: '打通 AI 工程师核心闭环：调大模型 API、指数退避防限流、手写 20 题 Eval Harness、彻底拿下 SQL 窗口函数与双料限时 Mock。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'pysql-sub-2',
          title: 'Day 4 – Day 7 详细执行手册与标准答案',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            makeSprintLesson(
              'pysql-d4',
              'Day 4 · 调 LLM API 结构化 JSON + SQL CTE 分层（3.5h 逐分钟教材）',
              '写出带 JSON 解析兜底的工单分类器；用 SQL CTE (WITH ...) 优雅拆解多层业务逻辑。',
              `## Day 4 学习目标
今天正式进入 AI 工程核心：让 Python 调大模型并返回**程序可解析的结构化 JSON**；同时学会 SQL 最优雅的代码组织方式——**CTE (\`WITH ...\`)**。

---

### Block 1 · Python 调 API 与 JSON 校验（105 分钟）

#### 1. 真实环境调 OpenAI / Claude API 的标准骨架
\`\`\`python
import json, os, requests

def call_llm_json(ticket_text: str) -> dict:
    api_key = os.environ.get("OPENAI_API_KEY")
    resp = requests.post(
        "https://api.openai.com/v1/chat/completions",
        headers={"Authorization": f"Bearer {api_key}"},
        json={
            "model": "gpt-4o-mini",
            "response_format": {"type": "json_object"},  # 强制返回合法 JSON
            "messages": [
                {"role": "system", "content": "Classify support ticket into JSON: {intent, urgency}."},
                {"role": "user", "content": ticket_text},
            ],
        },
        timeout=15,
    )
    resp.raise_for_status()
    raw_content = resp.json()["choices"][0]["message"]["content"]
    return json.loads(raw_content)
\`\`\`

#### 2. 本地无 Key 实战：\`day04/drill_04_llm_classify.py\`
补全 \`classify_ticket\` 函数（参考解）：
\`\`\`python
def classify_ticket(text: str) -> dict:
    try:
        raw = mock_llm_classify(text)
        parsed = json.loads(raw)
        if "intent" not in parsed or "urgency" not in parsed:
            raise ValueError("Missing required keys")
        return parsed
    except (json.JSONDecodeError, ValueError, TypeError):
        return {"intent": "unknown", "urgency": "medium"}
\`\`\`

---

### Block 2 · SQL CTE (\`WITH ...\`) 分层拆解（60 分钟）

> **为什么要用 CTE？** 嵌套子查询像“洋葱”，读起来要从最里面往外剥；**CTE** 像流水线，第一步清洗、第二步去重、第三步聚合，面试官一眼看懂你的逻辑！

在 \`mock_sql_runner.py\` 运行下面查询，算出每个客户层级 (\`tier\`) 的失败率：
\`\`\`sql
WITH valid_tickets AS (
    SELECT ticket_id, customer_id, status, latency_ms
    FROM tickets
    WHERE customer_id IS NOT NULL
      AND latency_ms > 0
)
SELECT
    c.tier,
    COUNT(*) AS total_tickets,
    SUM(CASE WHEN v.status = 'failed' THEN 1 ELSE 0 END) AS failed_cnt,
    ROUND(
        100.0 * SUM(CASE WHEN v.status = 'failed' THEN 1 ELSE 0 END) / COUNT(*),
        1
    ) AS fail_rate_pct
FROM valid_tickets v
JOIN customers c ON v.customer_id = c.customer_id
GROUP BY c.tier
ORDER BY fail_rate_pct DESC;
\`\`\`
> 💡 **细节注意**：\`100.0 * ... / COUNT(*)\` 里乘以 \`100.0\`（浮点数）非常关键！在 SQLite/Postgres 中，整数除以整数会直接截断成 \`0\`。

---

### Block 3 · 每日 30 分钟英文复盘
> *"I structure complex SQL diagnostics with CTEs—isolating dirty-row filtering in Step 1 before joining and aggregating—so anyone on the team can audit the numerator and denominator in seconds."*`
            ),
            makeSprintLesson(
              'pysql-d5',
              'Day 5 · 指数退避重试 + SQL 窗口函数三剑客（3.5h 逐分钟教材）',
              '给不稳定的 API 加上 backoff 重试；彻底拿下 ROW_NUMBER 去重与 LAG 环比分析。',
              `## Day 5 学习目标
生产环境里，API 一定会有 \`429 Rate Limit\` 和超时；业务表里，工单一定会有重复推送的状态流水。今天一次拿下**指数退避重试**与 **SQL 窗口函数**两大高频考点！

---

### Block 1 · Python 指数退避重试：\`day05/drill_05_retry_timeout.py\`（90 分钟）

手写实现 \`call_with_retry\`（参考解）：
\`\`\`python
import time

def call_with_retry(query: str, max_retries: int = 3) -> str:
    delay = 0.2
    for attempt in range(1, max_retries + 1):
        try:
            return flaky_api_call(query)
        except TimeoutError as e:
            print(f"[Attempt {attempt}] 失败: {e}")
            if attempt == max_retries:
                return f"FALLBACK: queued_for_human ({query})"
            time.sleep(delay)
            delay *= 2  # 0.2s -> 0.4s -> 0.8s（指数退避）
\`\`\`

---

### Block 2 · SQL 窗口函数三剑客（90 分钟）

> **一句话理解窗口函数**：普通 \`GROUP BY\` 会把多行“压扁”成一行；而 **窗口函数 \`OVER (PARTITION BY ... ORDER BY ...)\`** 保留每一行，只是在旁边多算出一列“组内排名”或“上一行的值”！

#### 实战 1：\`ROW_NUMBER()\` 按工单去重（保留最新状态）
在 \`fde_practice.db\` 中，\`T-1001\` 有两条记录（09:00 \`open\` 和 14:30 \`resolved\`）。用下面 SQL 精确去重：
\`\`\`sql
WITH ranked AS (
    SELECT
        ticket_id,
        customer_id,
        status,
        created_at,
        ROW_NUMBER() OVER (
            PARTITION BY ticket_id
            ORDER BY created_at DESC
        ) AS rn
    FROM tickets
)
SELECT ticket_id, customer_id, status, created_at
FROM ranked
WHERE rn = 1;
\`\`\`

#### 实战 2：\`LAG()\` 计算每个客户相邻两笔订单金额变化
\`\`\`sql
SELECT
    customer_id,
    order_id,
    created_at,
    amount_usd,
    LAG(amount_usd) OVER (
        PARTITION BY customer_id
        ORDER BY created_at ASC
    ) AS prev_amount_usd
FROM orders;
\`\`\`

#### 实战 3：\`ROW_NUMBER\` vs \`RANK\` vs \`DENSE_RANK\` 面试必问对比
假设分数为 \`[100, 100, 90]\`：
- \`ROW_NUMBER()\` → \`1, 2, 3\`（强行给唯一序号，**去重必用它**）
- \`RANK()\` → \`1, 1, 3\`（并列第一后跳过第 2 名）
- \`DENSE_RANK()\` → \`1, 1, 2\`（并列第一后不跳号）

---

### Block 3 · 每日 30 分钟英文复盘
> *"Whenever a client's event table has duplicate webhook deliveries, I wrap a \`ROW_NUMBER() OVER (PARTITION BY ticket_id ORDER BY created_at DESC)\` inside a CTE and filter \`WHERE rn = 1\` to snapshot the latest state cleanly."*`
            ),
            makeSprintLesson(
              'pysql-d6',
              'Day 6 · 手写 20 题 Eval Harness + DataLemur 商业 SQL（3.5h 逐分钟教材）',
              '用 eval_set.jsonl 跑出准确率与延迟对比表（A→B 数字），并完成 4 道真实商业分析 SQL。',
              `## Day 6 学习目标
这是你从“会写脚本”跃迁到 **“能和资深 AI 工程师平等对话”** 的关键一天：亲手写出一个 **20 题 Eval Harness**，把准确率从 v1 的低基线拉升到 v2 的 **85%–100%**，拿到简历上最硬核的 \`A → B\` 数字！

---

### Block 1 · 手写 Eval Harness：\`day06/drill_06_eval_harness.py\`（120 分钟）

1. 先运行 \`drill_06_eval_harness.py\` 里的 \`predict_v1\`，观察它错在了哪些 Badcase 上；
2. 编写主循环：逐条比对 \`(intent == expected_intent) and (urgency == expected_urgency)\`，记录 \`time.perf_counter()\` 总耗时，打印每条 \`[FAIL]\` 明细；
3. 根据 Badcase 迭代出 \`predict_v2\`（完整参考解见 \`solutions/day06_eval_solution.py\`）：
\`\`\`bash
python3 solutions/day06_eval_solution.py
# 输出示例: Eval Pass Rate: 20/20 (100.0%), total=0.04ms
\`\`\`
> **FDE 思维迁移**：真实项目里，把 \`predict_v2\` 换成你的 RAG + Prompt 版本，每天跑一遍 \`eval_set.jsonl\`，就能第一时间发现 Prompt 改动有没有造成回归（Regression）。

---

### Block 2 · DataLemur 真实商业 SQL 冲刺（60 分钟）
打开 **DataLemur**，按标签筛选 **TikTok / Amazon / Stripe** 的 Easy/Medium 题，限时做 4 道，强制自己严格按这 3 步写：
1. 先用注释写清粒度（每行代表一个用户还是一个订单？）；
2. 第一层 CTE 做过滤与去重；
3. 主查询做聚合或窗口排名。

---

### Block 3 · 每日 30 分钟英文复盘
> *"Instead of eyeballing 3 cherry-picked examples, I wired a 20-case binary JSONL eval harness with latency tracking—catching slice regressions before they hit production and lifting pass rate from 35% to 100%."*`
            ),
            makeSprintLesson(
              'pysql-d7',
              'Day 7 · 限时双料 Mock + 2 分钟英文 Code Walkthrough 模板（3.5h）',
              '闭卷完成 45 分钟 Python + 30 分钟 SQL 限时模拟，并用英文流畅讲解防御性设计与工程权衡。',
              `## Day 7 学习目标
把前 6 天的全部肌肉记忆压缩进一次**真正的面试模拟**，并背熟 2 分钟英文 **Code Walkthrough** 收尾话术。

---

### Block 1 · 45 分钟 Python 闭卷 Mock
新建 \`day07/final_mock.py\`，不看答案独立完成下面 3 个需求：
1. 读取 \`data/tickets_dirty.json\`，过滤缺失 \`customer_id\`、空 \`text\` 或 \`latency_ms <= 0\` 的脏行，打印被隔离的脏工单 ID；
2. 对有效工单调用分类函数（带 \`try/except\` JSON 兜底）；
3. 用 \`collections.Counter\` 输出有效工单 \`channel\` 分布 Top 3。

---

### Block 2 · 30 分钟 SQL 闭卷 Mock
在 \`day07/mock_sql_runner.py\` 闭卷写出一条完整 SQL：
- 先用 \`CTE + ROW_NUMBER()\` 对 \`tickets\` 按 \`ticket_id\` 去重（保留最新状态），同时过滤 \`latency_ms > 0\`；
- 再 \`LEFT JOIN customers\`，统计每个 \`tier\` 的**有效工单总数**、**失败工单数**与**平均耗时**。

---

### Block 3 · 2 分钟英文 Code Walkthrough 模板（面试杀招）
写完代码后，面试官一定会说 *"Walk me through your code."*——直接套用这段结构化表达：

> *"Let me walk you through how I structured this defensively.*
>
> *First, I treat incoming enterprise JSON as untrusted—so I normalize types, use \`.get()\` fallbacks, and quarantine malformed rows into a dead-letter list instead of letting one poison record crash the batch.*
>
> *Second, on the API boundary, I wrap calls with timeouts, exponential backoff for 429s, and strict \`json.loads\` schema validation so transient failures degrade gracefully.*
>
> *Finally, on the SQL and verification side, I use CTEs plus \`ROW_NUMBER()\` to deduplicate event streams cleanly, and wire a binary JSONL eval harness so every iteration gives us a measurable pass-rate delta."*`
            ),
          ],
        },
      ],
    },
  ],
  published: true,
  updatedAt: '2026-12-06T17:10:00Z',
};
