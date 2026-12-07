import { DEFAULT_HERO_STYLE, DEFAULT_MODULE_STYLE, DEFAULT_SUBSECTION_STYLE } from './typography';
import { CourseSyllabus } from './types';

function makeSprintLesson(id: string, title: string, summary: string, md: string) {
  const escaped = md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const html = escaped
    .split('\n\n')
    .map((block) => {
      const b = block.trim();
      if (!b) return '';
      if (b.startsWith('```')) {
        const inner = b.replace(/^```[a-zA-Z0-9_-]*\n?/, '').replace(/```$/, '');
        return `<pre style="background:#0F172A;color:#E2E8F0;padding:12px 14px;border-radius:8px;overflow-x:auto;font-size:12.5px;line-height:1.55;margin:10px 0;"><code>${inner}</code></pre>`;
      }
      if (b.startsWith('### ')) {
        return `<h3 style="margin:16px 0 8px;font-size:16.5px;font-weight:700;color:#111827;">${b.slice(4)}</h3>`;
      }
      if (b.startsWith('## ')) {
        return `<h2 style="margin:18px 0 8px;font-size:18px;font-weight:700;color:#111827;">${b.slice(3)}</h2>`;
      }
      if (b.startsWith('&gt; ')) {
        return `<blockquote style="margin:10px 0;padding:10px 14px;border-left:3.5px solid #6E32F5;background:#F8F6FF;border-radius:0 8px 8px 0;color:#1F2430;line-height:1.65;">${b.slice(5).replace(/\n&gt; /g, '<br/>')}</blockquote>`;
      }
      return `<p style="margin:7px 0;line-height:1.7;color:#1F2430;">${b.replace(/\n/g, '<br/>')}</p>`;
    })
    .join('\n');

  return {
    id,
    title,
    kind: 'lesson' as const,
    summary,
    content: md,
    contentHtml: `<div style="background:#FFFFFF;border:1px solid #E5E7EB;border-radius:14px;padding:20px 22px;">${html}</div>`,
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
    '专为 0 基础 PM 转 FDE / FDPM 定制：不刷偏门算法，每天 3.5 小时精确到分钟，7 天拿下脏数据清洗、LLM API 重试、Eval Harness 与 SQL 窗口函数。配套本地可运行沙盒 fde-7day-sprint。',
  highlights: [
    '每天 3.5h 拆到分钟：Block 1 Python (1.5-2h) + Block 2 SQL (1h) + Block 3 每日交付产出 (0.5h)',
    '聚焦 FDE 面试 80% 真题：JSON/CSV 清洗、Counter/Set 对账、API 重试、20 题 Eval Harness',
    'SQL 精准突破：LEFT JOIN 查孤儿数据、CTE 分层、ROW_NUMBER 去重与 LAG 环比',
    '配套本地工作区 fde-7day-sprint（含 tickets_dirty.json、eval_set.jsonl 与 SQLite 真库）',
  ],
  modules: [
    {
      id: 'pysql-mod-0',
      title: '模块一：Day 0 极简环境与 0 基础学习铁律',
      description: '15 分钟配好零阻力环境，避开 90% 新手盲区。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'pysql-sub-0',
          title: '战略定位与环境准备',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            makeSprintLesson(
              'pysql-d0-setup',
              '00 · 为什么 FDE 只学 20% 核心语法 + 15 分钟零阻力环境',
              '明确边界（不刷二叉树/Django），直接用 Cursor + 本地 Python3 + SQLite 沙盒开干。',
              `## 核心战略：用 20% 语法覆盖 80% FDE/FDPM 面试与现场实战

> FDE / FDPM 面试不考红黑树、动态规划或 Django 建站；它考的是：**拿到一团脏 JSON / CSV 和几张业务表，能不能 30 分钟写出清洗脚本、调通大模型 API、跑出 Eval 准确率，并用 SQL 查出数据口径问题。**

### 15 分钟极简环境清单
1. **本地实战工作区**：在 Cursor / VS Code 打开 \`/Users/chenxingwang/.gemini/antigravity/scratch/fde-7day-sprint\`
2. **Python 检查**：终端输入 \`python3 --version\`（确认 >= 3.9）
3. **SQL 双引擎**：
   - Day 1–3 语法闯关：浏览器打开 **SQLBolt**（零安装即时反馈）
   - Day 1–7 本地真库实战：直接运行 \`python3 day07/mock_sql_runner.py\` 连接内置 \`data/fde_practice.db\`
   - Day 6 商业真题：注册免费 **DataLemur**（专刷 Easy/Medium 商业分析 SQL）

### 0 基础防卡壳 3 条铁律
1. **5 分钟卡壳原则**：卡住超过 5 分钟立刻问 AI，但要求“只给思路提示不直接给全代码”。
2. **绝对禁止只看不敲**：哪怕 20 行代码也要亲手敲一遍并运行成功，记住报错长什么样。
3. **PM 思维先于代码**：写 SQL 前先写清“分子/分母/去重粒度”；写 Eval 前先定好 Pass/Fail 标准。`
            ),
          ],
        },
      ],
    },
    {
      id: 'pysql-mod-1',
      title: '模块二：Day 1–Day 3 基础破冰与脏数据清洗',
      description: '从零写出第一行 Python 统计脚本，掌握 SQL 聚合与 LEFT JOIN 对账。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'pysql-sub-1',
          title: 'Day 1 – Day 3 逐小时执行手册',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            makeSprintLesson(
              'pysql-d1',
              'Day 1 · Python 字典/循环 + SQL 基础过滤（3.5h）',
              '掌握变量、list、dict、for 循环、if/else 与 SQL SELECT/WHERE/ORDER BY。',
              `## Day 1 时间表（总计 3.5 小时）

### Block 1 · Python 核心（105 分钟）
- **00–35 min**：变量、字符串 f-string、\`list\` 列表（增删改查切片）、\`dict\` 字典（key-value 取值与 \`.get()\` 防报错）。
- **35–75 min**：\`for\` 循环遍历列表与字典 + \`if / elif / else\` 条件判断。
- **75–105 min**：看懂 Python 报错信息（\`KeyError\` / \`TypeError\` / \`IndexError\`），亲手完成 \`day01/drill_01_python.py\`（统计 5 条客服工单的 intent 分布并找出所有 open 工单）。

### Block 2 · SQL 基础（60 分钟）
- **00–40 min**：刷完 SQLBolt Lesson 1–5（\`SELECT\`、\`WHERE\`、\`AND/OR\`、\`ORDER BY\`、\`LIMIT\`、\`DISTINCT\`）。
- **40–60 min**：在 \`mock_sql_runner.py\` 跑通 Day 1 查询：找出 \`status = 'failed'\` 且 \`latency_ms > 500\` 的工单并按耗时降序。

### Block 3 · 每日复盘（30 分钟）
- 闭眼口述：\`dict[key]\` 和 \`dict.get(key, 0)\` 在生产环境处理脏数据时的区别。`
            ),
            makeSprintLesson(
              'pysql-d2',
              'Day 2 · try/except 脏 JSON 清洗 + SQL 分组聚合（3.5h）',
              '学会写 def 函数、try/except 异常处理、读写 json 文件，以及 SQL GROUP BY / HAVING / CASE WHEN。',
              `## Day 2 时间表（总计 3.5 小时）

### Block 1 · Python 脏数据清洗（105 分钟）
- **00–35 min**：\`def\` 定义函数（参数、返回值、类型标注）、列表推导式 \`[x for x in items if ...]\`。
- **35–70 min**：\`try / except ValueError\` 异常处理 + \`json.loads()\` / \`json.dumps()\` 读写本地 JSON。
- **70–105 min**：完成 \`day02/drill_02_dirty_json.py\`，清洗 \`data/tickets_dirty.json\`：过滤缺失 \`customer_id\`、空 \`text\`、以及 \`latency_ms <= 0\`（含字符串 \`"310"\` 强转 \`int\`）。

### Block 2 · SQL 聚合与分桶（60 分钟）
- **00–40 min**：刷完 SQLBolt Lesson 6–11（\`COUNT / SUM / AVG\`、\`GROUP BY\`、\`HAVING\`）。
- **40–60 min**：练习 \`CASE WHEN\` 分桶（把工单按耗时分为 fast <300ms / normal / slow >800ms），并过滤掉 \`latency_ms <= 0\` 的脏行。

### Block 3 · 每日复盘（30 分钟）
- 口述：SQL 里 \`WHERE\`（分组前过滤行）和 \`HAVING\`（分组后过滤聚合结果）的区别。`
            ),
            makeSprintLesson(
              'pysql-d3',
              'Day 3 · Counter/Set 对账 + SQL LEFT JOIN 查孤儿记录（3.5h）',
              '用 Set 与 Counter 解决 80% 面试集合题；用 LEFT JOIN 找出未建档客户与异常工单。',
              `## Day 3 时间表（总计 3.5 小时）

### Block 1 · Python 高频内置工具（105 分钟）
- **00–40 min**：\`set\` 集合去重与差集（\`A - B\`）、交集（\`A & B\`）。
- **40–70 min**：\`from collections import Counter, defaultdict\`（\`Counter(logs).most_common(3)\` 一行求 Top-K）。
- **70–105 min**：完成 \`day03/drill_03_sets_counter.py\`（找出签约但零工单的 Ghost 客户 + 不在名单的 Orphan 账号 + 报错日志 Top 2）。

### Block 2 · SQL 多表对账（60 分钟）
- **00–30 min**：吃透 \`INNER JOIN\` vs \`LEFT JOIN\`（左表全保留，右表匹配不上补 \`NULL\`）。
- **30–60 min**：在 \`fde_practice.db\` 写出两条 FDE 必考对账 SQL：
  1) 找出 \`customers\` 有但 \`tickets\` 没有的客户（\`WHERE t.ticket_id IS NULL\`）
  2) 找出 \`tickets\` 里 \`customer_id\` 在 \`customers\` 查不到的脏工单。

### Block 3 · 每日复盘（30 分钟）
- 对着镜子用英文说 1 分钟：*"How I reconcile orphan records between CRM and support tickets using LEFT JOIN and Python sets."*`
            ),
          ],
        },
      ],
    },
    {
      id: 'pysql-mod-2',
      title: '模块三：Day 4–Day 7 LLM API、窗口函数、Eval 与 Mock',
      description: '打通 AI 工程师核心闭环：调 API、防超时、写 Eval Harness、掌握 SQL 窗口函数。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'pysql-sub-2',
          title: 'Day 4 – Day 7 逐小时执行手册',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            makeSprintLesson(
              'pysql-d4',
              'Day 4 · 调 LLM API 结构化输出 + SQL CTE 分层（3.5h）',
              '实现工单自动分类器并返回合法 JSON；用 SQL CTE (WITH) 告别多层嵌套子查询。',
              `## Day 4 时间表（总计 3.5 小时）

### Block 1 · Python 调 API 与 JSON 校验（105 分钟）
- **00–40 min**：理解 HTTP POST、Header、API Key 环境变量读取（\`os.environ.get\`），以及 \`requests\` / \`openai\` SDK 基本用法。
- **40–75 min**：强制模型输出 JSON（Structured Output / JSON mode），并用 \`try/except json.JSONDecodeError\` 做解析兜底。
- **75–105 min**：完成 \`day04/drill_04_llm_classify.py\`，跑通工单意图分类 \`{intent, urgency}\`。

### Block 2 · SQL CTE 分层拆解（60 分钟）
- **00–60 min**：学习 \`WITH valid_tickets AS (...) SELECT ...\` 语法。把 Day 2 的脏数据过滤放进第一个 CTE，把客户层级聚合放在主查询，算出每个 \`tier\`（enterprise / growth / starter）的工单失败率。

### Block 3 · 每日复盘（30 分钟）
- 体会：为什么生产环境里 **CTE** 的可读性和可调试性远胜过嵌套子查询。`
            ),
            makeSprintLesson(
              'pysql-d5',
              'Day 5 · 指数退避重试 + SQL 窗口函数三剑客（3.5h）',
              '给 API 加 timeout 与 backoff 重试；彻底拿下 ROW_NUMBER、LAG/LEAD 与累计 SUM。',
              `## Day 5 时间表（总计 3.5 小时）

### Block 1 · 抗脆弱工程（90 分钟）
- **00–45 min**：理解 \`429 Rate Limit\` 和 \`502/Timeout\`，手写指数退避（\`0.2s -> 0.4s -> 0.8s\`）。
- **45–90 min**：完成 \`day05/drill_05_retry_timeout.py\`，确保 60% 概率报错的模拟接口能稳定重试成功或优雅降级。

### Block 2 · SQL 窗口函数三剑客（90 分钟）
- **00–45 min**：理解 \`OVER (PARTITION BY ... ORDER BY ...)\`（不压缩行数，按组内排序/计算）。
- **45–90 min**：在 \`fde_practice.db\` 亲手写出：
  1) \`ROW_NUMBER()\` 按 \`ticket_id\` 分组按时间倒序取 \`rn = 1\`（去重保留最新状态！）
  2) \`LAG(amount_usd)\` 计算每个客户相邻两笔订单的金额差（识别增购/缩水）。

### Block 3 · 每日复盘（30 分钟）
- 口述：\`ROW_NUMBER()\`、\`RANK()\`、\`DENSE_RANK()\` 在处理并列第一时的区别。`
            ),
            makeSprintLesson(
              'pysql-d6',
              'Day 6 · 手写 20 题 Eval Harness + DataLemur 商业 SQL（3.5h）',
              '用 eval_set.jsonl 跑出准确率与耗时对比表（A→B 数字），并刷 4 道真实商业 SQL。',
              `## Day 6 时间表（总计 3.5 小时）

### Block 1 · 手写 Eval Harness（120 分钟）
- **00–60 min**：完成 \`day06/drill_06_eval_harness.py\`：读取 \`data/eval_set.jsonl\` 20 条测试集，跑通 \`predict_v1\`，统计 Pass Rate、耗时并打印所有 Badcase。
- **60–120 min**：对照 Badcase 迭代出 \`predict_v2\`（可参考 \`solutions/day06_eval_solution.py\`），把通过率拉到 **85%–100%**！这就是你简历和面试里的核心 \`A → B\` 证据。

### Block 2 · DataLemur 商业 SQL 实战（60 分钟）
- 在 DataLemur 选 **TikTok / Amazon / Stripe** 标签的 Easy/Medium 题，限时刷 4 道（重点练转化漏斗、次日留存、Top-N 榜单）。

### Block 3 · 每日复盘（30 分钟）
- 整理今天跑出的 Badcase 分类表（哪些是规则漏了，哪些需要升级成语义检索/LLM）。`
            ),
            makeSprintLesson(
              'pysql-d7',
              'Day 7 · 双料限时 Mock + 2 分钟英文 Code Walkthrough（3.5h）',
              '不看答案完成 45 分钟 Python + 30 分钟 SQL 限时模拟，并用英文流畅讲解架构与权衡。',
              `## Day 7 时间表（总计 3.5 小时）

### Block 1 · 45 分钟 Python 限时 Mock（闭卷）
- 新建空白文件 \`day07/final_mock.py\`，不看提示重写：
  1. 读取 \`data/tickets_dirty.json\` 并过滤脏行；
  2. 对有效工单调用分类器（带重试保护）；
  3. 统计各 intent 分布并输出 \`Counter\` Top 3。

### Block 2 · 30 分钟 SQL 限时 Mock（闭卷）
- 在 \`day07/mock_sql_runner.py\` 闭卷写出：
  1. 用 \`CTE + ROW_NUMBER\` 对 \`tickets\` 去重；
  2. \`LEFT JOIN customers\` 算出每个 \`tier\` 的有效工单数与平均耗时。

### Block 3 · 2 分钟英文 Code Walkthrough 模板（面试收尾杀招）
> *"Let me walk you through how I structured this defensively. First, I treat incoming enterprise JSON as untrusted—so I normalize types and quarantine malformed rows instead of letting one poison record crash the batch. Second, I wrap the classifier call with exponential backoff and a structured fallback so transient 429s don't break the pipeline. Finally, I wire a 20-case binary eval harness right into the script so every prompt or rule tweak immediately gives me a concrete pass-rate delta."*`
            ),
          ],
        },
      ],
    },
  ],
  published: true,
  updatedAt: '2026-12-06T16:30:00Z',
};
