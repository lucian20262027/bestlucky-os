import { CourseSyllabus } from './types';

function inlineMd(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(
      /`([^`]+)`/g,
      '<code style="background:#F4F0FF;color:#5D26D9;padding:1px 5px;border-radius:4px;font-size:0.9em;">$1</code>'
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function mdToStyledHtml(md: string): string {
  const lines = md.split('\n');
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();

    if (!line.trim()) {
      i++;
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      out.push('<hr style="margin:16px 0;border:none;border-top:1px solid #ECEEF4;" />');
      i++;
      continue;
    }

    if (line.startsWith('# ')) {
      out.push(
        `<h1 style="margin:0 0 12px;font-size:21px;font-weight:700;color:#111118;">${inlineMd(line.slice(2))}</h1>`
      );
      i++;
      continue;
    }

    if (line.startsWith('## ')) {
      out.push(
        `<h2 style="margin:20px 0 10px;font-size:18px;font-weight:700;color:#111118;">${inlineMd(line.slice(3))}</h2>`
      );
      i++;
      continue;
    }

    if (line.startsWith('> ')) {
      out.push(
        `<blockquote style="margin:10px 0;padding:10px 14px;border-left:3px solid #6E32F5;background:#F8F6FF;border-radius:0 8px 8px 0;color:#344054;">${inlineMd(line.slice(2))}</blockquote>`
      );
      i++;
      continue;
    }

    // Markdown table
    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const headers = line
        .trim()
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cols = lines[i]
          .trim()
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        rows.push(cols);
        i++;
      }
      const thHtml = headers
        .map(
          (h) =>
            `<th style="text-align:left;padding:8px 10px;border-bottom:2px solid #E4E7F0;background:#F8F9FC;font-weight:600;">${inlineMd(h)}</th>`
        )
        .join('');
      const trHtml = rows
        .map(
          (r) =>
            `<tr>${r
              .map(
                (c) =>
                  `<td style="padding:8px 10px;border-bottom:1px solid #F1F2F7;vertical-align:top;">${inlineMd(c)}</td>`
              )
              .join('')}</tr>`
        )
        .join('');
      out.push(
        `<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:13.5px;"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table></div>`
      );
      continue;
    }

    // Ordered / unordered list
    if (/^\s*(\d+\.|-)\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*(\d+\.|-)\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^\s*(\d+\.|-)\s+/, '');
        items.push(`<li style="margin:4px 0;">${inlineMd(itemText)}</li>`);
        i++;
      }
      out.push(`<ul style="margin:8px 0 12px 20px;padding:0;color:#1F2430;">${items.join('')}</ul>`);
      continue;
    }

    out.push(`<p style="margin:8px 0;color:#1F2430;">${inlineMd(line)}</p>`);
    i++;
  }

  return out.join('\n');
}

function makeLesson(
  id: string,
  title: string,
  summary: string,
  content: string
) {
  return {
    id,
    title,
    kind: 'lesson' as const,
    summary,
    published: true,
    completed: false,
    content,
    contentHtml: mdToStyledHtml(content),
  };
}

export const MASTER_CONTROL_COURSE: CourseSyllabus = {
  role: 'master-control',
  editionBadge: 'Control Center',
  heroTitle: 'Master Control Center & Routing',
  heroTitleStyle: {
    fontFamily: 'sans',
    fontSize: '2xl',
  },
  heroSubtitle:
    'Global interview command center from 00-MASTER-INDEX: 10 Loop Lessons, High-Frequency Routing Matrix, 6 Anti-Collision Iron Rules, V1↔V2 Term Switch, and 8-Point Audio Self-Audit.',
  highlights: [
    '10 Loop Lessons + 19-Topic Primary & Backup Story Matrix',
    'Pre-Flight 10-Min / 5-Min Checklist & 6 Anti-Collision Iron Rules',
    'V1 Big Tech Principal ↔ V2 AI Lab Term Switch, 3 Anchors & 8-Point Self-Audit',
  ],
  modules: [
    {
      id: 'mc-mod-1',
      title: '10 Loop Lessons & High-Frequency Story Routing Matrix',
      description:
        'Core L7 Principal delivery rules and exact Primary + Backup story routing for 19 high-frequency interview prompts.',
      titleStyle: {
        fontFamily: 'sans',
        fontSize: 'lg',
      },
      subSections: [
        {
          id: 'mc-mod-1-sub-1',
          title: 'Routing & Golden Rules',
          titleStyle: {
            fontFamily: 'sans',
            fontSize: 'base',
          },
          lessons: [
            makeLesson(
              'mc-mod-1-les-1',
              '1. 10 Loop Lessons & Dual-Wrapper Switch (V1 vs. V2)',
              '30s Elevator Context, 2-Metric Diet, Debrief One-Liner, L7 Principal Decision Frame, and V1 Big Tech vs. V2 AI Lab lineup.',
              `# Master Interview Question Bank — 10 Loop Lessons

> **Upgraded from your Amazon Sr PMT Loop Post-Mortem**

1. **30-Second Elevator Context**: First 2 sentences immediately explain *"what company, who had what mess, what breaks if unfixed, my core move."*
2. **2-Metric Diet**: Main story uses **1 Business Outcome + 1 Guardrail** (with plain-English units & baselines—no unexplained acronyms like \`CTR\` or \`400%\`). All extra numbers live in Follow-ups.
3. **Spoken & Lightly Humorous**: Short breathable sentences, contractions, zero PPT jargon, and 1 relatable human smile-moment per story.
4. **Natural Steering Hooks**: Vary steering naturally when appropriate (e.g., *"I can go deeper on the Engineering buy-in or the platform build—happy to go either way"*).
5. **Debrief One-Liner**: Every story ends with 1 quotable sentence framed around **systemic / org-level leverage** that the interviewer can copy-paste into debrief notes.
6. **Clarification Shield**: If someone speaks fast: *"I'm sorry, could you say that again? I want to make sure I answer exactly what you're asking."*
7. **L7 Principal Layer**: Start with a **10-second Decision Frame**, use **"I"** for decisions, diagnose **org/incentive root causes**, keep **executive restraint** (max 1–2 metaphors, zero performative slang), and always prep the **Secondary Failure Mode & Circuit Breaker** follow-up.
8. **Dual-Wrapper Switch (V1 vs. V2)**: Same Fact Card & numbers—switch only the **narrative lens**:
- **V1 Big Tech Principal** (\`platform\`, \`marketplace\`, \`cross-org\`, \`ops/toil\`): Org incentives + platform neutrality + feedback loops.
- **V2 AI Lab / AI-Native** (\`agent\`, \`evals\`, \`safety\`, \`oversight\`, \`controllability\`): Model/automation boundary + human veto + containment + evals.
- **V1 Lineup**: Labubu → Top Creators → Manila → 1→8 Cities (Bomie for 0→1).
- **V2 Lineup**: Bomie (0→1 Model Boundary) + Bomie (Open Prompt Box Evals) → Labubu (Triage & Containment) → Top Creators (Exploration/Exploitation) → Manila (HITL Handoff & Refund Guardrails).`
            ),
            makeLesson(
              'mc-mod-1-les-2',
              '2. High-Frequency Topic → Primary & Backup Story Matrix (19 Topics)',
              'Instant Primary + Backup routing table across 0→1, Crisis, Influence Without Authority, Metric Drop, XFN Conflict, GenAI Safety & System Design.',
              `## High-Frequency Topic → Primary & Backup Story Matrix

| Interview Topic / Signal | Primary Story (First Call) | Backup Story (Second Call) | Course |
| :--- | :--- | :--- | :--- |
| **0→1 Product / End-to-End** | **Bomie** (Concierge → AI Commerce OS) | **Labubu** (VIP Crisis → Platform) | Success Stories |
| **Customer Obsession / Discovery** | **Bomie** (Content tool → Workflow OS) | **MAS Week-2 Cliff** (Silent suppression) | Success Stories / Data |
| **One-off → Scalable Platform** | **Labubu / Pop Mart** (15 brands → 60+) | **Germany Compliance** (Rule CMS) | Success Stories / XFN |
| **Influence Without Authority** | **Labubu / Pop Mart** (20% Eng on-call data) | **Germany Compliance** (Legal + Growth) | Success Stories / XFN |
| **Tight Timeline / Crisis** | **BFCM Manila** (100K backlog → 0 in 2 wks) | **Category Filter** (12 wks → 4 wks) | Success Stories / XFN |
| **Out of Scope / Ownership** | **Top Creators** (120 IG creators, 5x) | **BFCM Manila** (Stepping into Logistics/BPO) | Success Stories |
| **Multiple Priorities / Resources** | **0→1→10 Cold Start** (Search vs Supply) | **Scale 1→8 Cities** (4 P0s at once) | Data / Success Stories |
| **Incomplete Data / Uncertainty** | **Brazil Launch** (0 history → 15% test) | **Bomie** (WeChat concierge pilot) | Data / Success Stories |
| **Metric Drop / Root Cause** | **Brazil CTR Cliff** (18% → 6% overnight) | **MAS Week-2 Cliff** (Silent shadow-ban) | Data & Metrics |
| **Metrics / North Star / A/B Test** | **Seller Onboarding** (60d GMV + ITT/SRM) | **Creator Tipping** (Clarity vs Aspiration) | Data / Fail Stories |
| **Non-Obvious Insight / ROI** | **Subsidy / TDU** (60% wasted → 2.4x ROI) | **Shopify Selection** (40% → 74% coverage) | Data & Metrics |
| **Disagree with Engineering** | **Category Filter** (5-min cache MVP) | **Cross-Border Support** (Rules vs ML) | XFN Conflict |
| **Disagree with Manager / VP** | **Japan Creator** (72h ATT privacy fix) | **TikTok Ban** (Migration + Restore) | XFN / Fail Stories |
| **Disagree & Commit** | **Cross-Border Support** (Decision tables) | — | XFN Conflict |
| **Critical Feedback** | **Smart Ads Tool** ("Too direct" → 4wk cal) | **Creator Tipping** (Ignored Ops warning) | XFN / Fail Stories |
| **Feature Failure / Kill Feature** | **Creator Tipping** (<5% → 31% opt-in) | **Bomie Prompt Box** (Killed open box, +80%) | Fail / Success Stories |
| **Technical Mistake / Resilience** | **Bomie Burst Traffic** (Sync → Async queue) | **Real-Time Prompt** (30ms Fast/Slow) | Success / System Design |
| **GenAI Safety / Evals / RAG** | **SAIO** (0.85 threshold, 28% auto) | **Bomie Prompt Box** (Real-user golden set) | System Design / Success |
| **System Design (AI / Routing)** | **GenAI Resolution** (Understand/Resolve/Prevent) | **Channel Arbiter** (Utility-ranked routing) | System Design |`
            ),
          ],
        },
      ],
    },
    {
      id: 'mc-mod-2',
      title: 'Pre-Flight Checklist, 6 Anti-Collision Rules & Course Navigation',
      description:
        'Pre-interview 10-min / 5-min ritual, 6 overlapping-story collision locks, and cross-course navigation map.',
      titleStyle: {
        fontFamily: 'sans',
        fontSize: 'lg',
      },
      subSections: [
        {
          id: 'mc-mod-2-sub-1',
          title: 'Control Center Playbook',
          titleStyle: {
            fontFamily: 'sans',
            fontSize: 'base',
          },
          lessons: [
            makeLesson(
              'mc-mod-2-les-1',
              '3. 考前 10 分钟清单 & 6 组同源防撞铁律 (0.1 & 0.2)',
              '同一轮面试中，同源故事只能选一条，禁止重复调用（Top Creators / GenAI Ads / Creator Tipping / Bomie Prompt Box / Burst Traffic / BFCM）。',
              `## 0.1 考前 10 分钟 / 5 分钟动作清单

1. **面试前 10 分钟**：先扫下方「0.2 全局同源防撞清单」，锁定今天**同一轮禁止同时使用**的同源故事（也可直接在 \`/pipeline\` 的 **4-Round Story Lock** 锁定各轮案例）。
2. **面试前 5 分钟**：根据本轮面试官角色（Safety / Deployment / System Design / Marketplace Growth），扫对应课程的 \`0. Playbook\` 路由表，锁定 1–2 个首选主攻故事。
3. **讲完 85–90s 主稿后**：用自带的 **Steering Hook** 把麦克风交还面试官，引导对方追问你最熟的护栏或架构层。

---

## 0.2 全局同源防撞清单（总开关）

> **铁律**：同一轮面试中，同源故事**只能选一条**，禁止重复调用。

| # | 同源组 | 主版本（首选） | 备选视角版本 | 使用规则 |
|---|---|---|---|---|
| 1 | **Instagram Top Creators** | \`Success Stories → Execution Story 5\`（机制所有权 + 20% 流量上限） | 同课时内 \`Alternative Angle (Influence Without Authority)\` | 默认主版本；仅被问外部无职权拉新时切 IWA 视角 |
| 2 | **GenAI Ads Assistant（8 国上线）** | \`XFN Conflict → 5. Smart Ads Tool\`（Critical Feedback 反思） | \`XFN Conflict → 6. Global Master Calendar\`（全球合规统筹） | 被问负面反馈用 \`Smart Ads\`；被问全球多时区发布统筹用 \`Master Calendar\` |
| 3 | **Creator Tipping** | \`Fail Stories → 1. Creator Tipping\`（完整 6 周重发 STAR） | \`Communication → 2. / 3. Bad News\`（精简口述示例） | 同一轮只讲一次，完整版优先 |
| 4 | **Bomie Prompt Box** | \`Success Stories → Bomie Story 2\` | \`Fail Stories → 2. Bomie Prompt Box\` | 两处为同一故事，同一轮只讲一次 |
| 5 | **Bomie Burst Traffic** | \`Success Stories → Bomie Angle 4\` | \`Fail Stories → 3. Bomie Burst Traffic\` | 两处为同一故事，同一轮只讲一次 |
| 6 | **BFCM（事前 vs 事后）** | \`Success Stories → Execution Story 8: BFCM GTM\`（Pre-Launch 战情室） | \`Execution Story 4: Manila Crisis\`（Post-Order BPO 救火） | 可互补，但**避免连续两轮都以“救火”开场** |`
            ),
            makeLesson(
              'mc-mod-2-les-2',
              '4. 跨 8 大课程一页式总导航 (0.3)',
              'One-page navigation table across Self Intro, Success Stories, Data/Metrics, XFN, System Design, Deployment, Communication & Fail Stories.',
              `## 0.3 跨课程一页式总导航

| 课程名称 | 路由路径 | 核心考察维度 | 首选王牌 |
|---|---|---|---|
| **Master Control Center** | \`/courses/master-control\` | 10 Loop Lessons、路由矩阵、6 组防撞、V1↔V2 切换 | 本控制中心 |
| **Self Intro & Culture Fit** | \`/courses/self-intro\` | 自我介绍、个人价值观、AI/Big Tech Fit | \`V1 Big Tech / V2 AI Lab\` 双版 Intro |
| **Success Stories** | \`/courses/success-stories\` | 0→1 AI 产品、危急执行、资源稀缺、从零到规模化 | \`Bomie S1/S2\`、\`Labubu\`、\`Drop-in Kit\`、\`BFCM\` |
| **Data, Metrics & Growth** | \`/courses/data-metrics-growth\` | 指标体系、A/B 严谨性、断崖根因、单位经济 | \`Seller Onboarding\`、\`Brazil Launch\`、\`MAS\`、\`TDU\` |
| **XFN Conflict & Failures** | \`/courses/xfn-conflict-failures\` | 多方死锁、研发分歧、顶住 VP、Disagree & Commit | \`Cross-Border\`、\`Japan ATT\`、\`Germany CMS\` |
| **System Design & GenAI** | \`/courses/system-design\` | GenAI 安全边界、低延迟架构、多渠道仲裁 | \`SAIO\`、\`30ms Fast/Slow\`、\`GenAI CS\`、\`Arbiter\` |
| **Enterprise & AI Deployment** | \`/courses/deployment\` | Pilot→Scale、安全闸门、FDPM/FDE 边界、交付度量 | \`Bomie Dual-Loop\`、\`Ownership Contract\`、\`Telemetry\` |
| **Communication & Buy-In** | \`/courses/communication-buyin\` | 报坏消息、高管权衡、非技术翻译、实地发现 | \`Bad News\`、\`VP Pushback\`、\`FDE Discovery\` |
| **Fail Stories** | \`/courses/fail-stories\` | 失败复盘、责任认领、自动化偏误与不可逆信任 | \`Creator Tipping\`、\`TikTok Ban\`、\`Prompt Box\` |`
            ),
          ],
        },
      ],
    },
    {
      id: 'mc-mod-3',
      title: 'V1↔V2 Term Switch, AI Lab 3 Anchors & 8-Point Audio Audit',
      description:
        'Terminology translation between Big Tech Principal and AI Lab FDE/FDPM, 3 mandatory AI Lab anchors, Honest Boundary template, and 80–95s recording audit.',
      titleStyle: {
        fontFamily: 'sans',
        fontSize: 'lg',
      },
      subSections: [
        {
          id: 'mc-mod-3-sub-1',
          title: 'Appendices A–D',
          titleStyle: {
            fontFamily: 'sans',
            fontSize: 'base',
          },
          lessons: [
            makeLesson(
              'mc-mod-3-les-1',
              '5. 附录 A/B/C｜V1↔V2 术语切换表 & AI Lab 3 必答锚点',
              '10 pairs of Big Tech vs. AI Lab phrasing, 3 mandatory AI Lab questions, and the Honest Boundary anti-BS template.',
              `## 附录 A｜V1（大厂 Principal）↔ V2（AI Lab）术语切换表

| V1 表达（Big Tech Principal） | V2 表达（AI Lab FDE / FDPM） |
|---|---|
| \`platform architecture\` | \`agent architecture / deployment system\` |
| \`stakeholder incentive misalignment\` | \`authority boundary misalignment\` |
| \`guardrail metric\` | \`counter-metric / safety countermetric\` |
| \`reversible technical debt\` | \`bounded, reversible exposure\` |
| \`compliance rule CMS\` | \`deterministic guardrail layer\` |
| \`human review queue\` | \`human-in-the-loop (HITL) capacity\` |
| \`peak readiness SLA\` | \`graceful degradation contract\` |
| \`A/B test\` | \`eval distribution / online-offline gap\` |
| \`false positive on fraud\` | \`over-guardrail false positive\` |
| \`audit trail\` | \`traceability & rollback snapshot\` |

---

## 附录 B｜V2 AI Lab 面试三个必答锚点

1. **哪部分是概率模型，哪部分是确定性系统？** —— 必须一句话切开，且说明为什么这样切。
2. **你怎么知道它变坏了？** —— 必须给出领先信号（\`override rate\` / \`fallback rate\` / \`人机分歧率\`），不能只答 CSAT 或留存。
3. **人在这里的否决权是什么？** —— 必须具体到“哪一步必须人签字 / 哪类意图强制转人工”。

---

## 附录 C｜Honest Boundary 通用模板（V2 防装假 AI 句式）

> *"This was a human support and operations system, not an agent system. The transferable principle is ___. What does not transfer is ___ — and I'd expect an AI deployment to add ___ on top of it."*`
            ),
            makeLesson(
              'mc-mod-3-les-2',
              '6. 附录 D｜80–95s 录音 8 项自检清单',
              '8-point self-audit rubric for every recorded 80–95s practice drill.',
              `## 附录 D｜80–95s 录音 8 项自检清单

| 检查项 | 合格标准 |
|---|---|
| **时长** | 80–95 秒，不超过 100 秒 |
| **指标饮食** | 主稿最多 1 个业务结果 + 1 个护栏指标（2-Metric Diet） |
| **数字基线** | 每个数字自带对比基线（从 X 到 Y） |
| **结构** | Situation ≤ 3 句；Action 有 2–3 个明确“我”的决定 |
| **术语密度** | 连续 2 个以上缩写即改写为大白话（AI Lab 轮 HITL/eval 除外） |
| **Debrief** | 结尾 1 句金句可直接被面试官抄进 debrief |
| **Steering Hook** | 结尾给出二选一追问方向 |
| **失败类** | 第一句直接认领责任，绝不用被动语态甩锅 |`
            ),
          ],
        },
      ],
    },
  ],
  published: true,
  updatedAt: '2026-12-02T13:55:00Z',
};
