import { CourseSyllabus } from './types';
import { DEFAULT_MODULE_STYLE, DEFAULT_SUBSECTION_STYLE } from './typography';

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
      out.push('<hr style="margin:20px 0;border:none;border-top:1px solid #ECEEF4;" />');
      i++;
      continue;
    }

    const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1].replace(/"/g, '&quot;');
      const src = imgMatch[2];
      out.push(
        `<div style="margin:14px 0;"><img src="${src}" alt="${alt}" style="max-width:100%;height:auto;border-radius:10px;border:1px solid #E5E7EB;box-shadow:0 2px 8px rgba(15,23,42,0.06);" /></div>`
      );
      i++;
      continue;
    }

    if (line.startsWith('# ')) {
      out.push(`<h1 style="margin:0 0 12px;font-size:21px;font-weight:700;color:#111118;">${inlineMd(line.slice(2))}</h1>`);
      i++;
      continue;
    }

    if (line.startsWith('## ')) {
      out.push(`<h2 style="margin:18px 0 10px;font-size:18px;font-weight:700;color:#111118;">${inlineMd(line.slice(3))}</h2>`);
      i++;
      continue;
    }

    // Merge consecutive blockquote lines (including bare ">" spacer lines) into one clean card
    if (line.trim() === '>' || line.startsWith('> ')) {
      const qParas: string[] = [];
      let currentPara: string[] = [];
      while (i < lines.length) {
        const raw = lines[i].trimEnd();
        if (raw.trim() === '>') {
          if (currentPara.length > 0) {
            qParas.push(currentPara.join(' '));
            currentPara = [];
          }
          i++;
        } else if (raw.startsWith('> ')) {
          currentPara.push(inlineMd(raw.slice(2)));
          i++;
        } else {
          break;
        }
      }
      if (currentPara.length > 0) {
        qParas.push(currentPara.join(' '));
      }
      const inner = qParas
        .map((p) => `<p style="margin:6px 0;line-height:1.75;color:#1F2430;">${p}</p>`)
        .join('');
      out.push(
        `<blockquote style="margin:12px 0;padding:14px 18px;border-left:3.5px solid #6E32F5;background:#F8F6FF;border-radius:0 12px 12px 0;">${inner}</blockquote>`
      );
      continue;
    }

    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const raw = lines[i].trim();
        if (!/^\|[\s\-:|]+\|$/.test(raw)) {
          rows.push(raw.slice(1, -1).split('|').map((c) => c.trim()));
        }
        i++;
      }
      if (rows.length > 0) {
        const header = rows[0];
        const body = rows.slice(1);
        const th = header
          .map((h) => `<th style="border:1px solid #E5E7EB;padding:8px 10px;text-align:left;background:#F8F6FF;font-weight:700;color:#111118;">${inlineMd(h)}</th>`)
          .join('');
        const trs = body
          .map(
            (r) =>
              `<tr>${r
                .map((c) => `<td style="border:1px solid #E5E7EB;padding:8px 10px;text-align:left;color:#1F2430;">${inlineMd(c)}</td>`)
                .join('')}</tr>`
          )
          .join('');
        out.push(`<div style="overflow-x:auto;margin:12px 0;"><table style="width:100%;border-collapse:collapse;font-size:13.5px;"><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table></div>`);
      }
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(`<li style="margin:4px 0;">${inlineMd(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ul style="margin:8px 0;padding-left:20px;list-style:disc;line-height:1.65;">${items.join('')}</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li style="margin:4px 0;">${inlineMd(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ol style="margin:8px 0;padding-left:22px;list-style:decimal;line-height:1.65;">${items.join('')}</ol>`);
      continue;
    }

    out.push(`<p style="margin:8px 0;line-height:1.7;color:#1F2430;">${inlineMd(line.trim())}</p>`);
    i++;
  }

  return out.join('\n');
}

function makeLesson(id: string, title: string, summary: string, md: string) {
  return {
    id,
    title,
    kind: 'lesson' as const,
    content: md,
    contentHtml: mdToStyledHtml(md),
    summary,
    published: true,
  };
}

const UNIFIED_SECTIONS = [
  {
    "id": "fde30-sub-1",
    "title": "一、岗位理解与需求发现 (Q1–Q6)",
    "lessons": [
      {
        "id": "fde30-zh-intro",
        "title": "0. 导语、高频优先顺序与考察结构",
        "summary": "通用 AI 应用/FDE 面试优先顺序与 5 大考察维度。",
        "md": "## 导语与常见考察结构\n\n> **面试优先顺序（通用 AI 应用开发岗位）**：Q3、Q4、Q5、Q7、Q8、Q10、Q11、Q13、Q14、Q15、Q16、Q17、Q18、Q21、Q26、Q28、Q30。其余题目用于进阶或特定岗位拓展；实际频率会随岗位和面试轮次变化，产品版本资讯不应当作通用必考题。\n\nFDE 的核心不是“给客户演示 AI”，而是进入客户真实环境，从模糊问题出发，完成需求发现、方案设计、编码集成、生产上线、采用推广和反馈闭环。\n\n| 能力 | 面试官想确认什么 |\n|---|---|\n| 问题发现与拆解 | 能否把“我们想用 AI”变成用户、流程、约束和可验证目标 |\n| 工程与 AI 系统设计 | 能否设计可以接入现有系统、可评测、可回滚的生产方案 |\n| 编码与调试 | 能否在陌生代码、脏数据和变化需求下写出可靠实现 |\n| 客户与项目推进 | 能否处理承诺、冲突、范围、采用和高压事故 |\n| 产品化反馈 | 能否区分一次性定制与可复用能力，把现场信号反馈给产品 |\n\n---"
      },
      {
        "id": "fde30-bilingual-q01",
        "title": "Q1: FDE 与后端工程师、解决方案架构师和咨询顾问有什么区别？",
        "summary": "中文原图要点 + 地道英文口语版：Q1: FDE 与后端工程师、解决方案架构师和咨询顾问有什么区别？",
        "md": "## Q1: FDE 与后端工程师、解决方案架构师和咨询顾问有什么区别？\n\n![Q1: FDE 与后端工程师、解决方案架构师和咨询顾问有什么区别？](/images/fde-guide/q01.png)\n\n- **🧠 图解记忆**：FDE 是以客户业务结果为目标、仍然直接写生产代码的工程岗位；\n- **30 秒回答**：\n  FDE 是以客户业务结果为目标、仍然直接写生产代码的工程岗位。后端工程师通常围绕通用产品边界长期建设；解决方案架构师更多给出架构建议和最佳实践；咨询顾问偏业务分析与组织推进。FDE 要把这几种能力连接起来，但不能因为“客户现场”就降低工程质量。\n- **可以从四个维度比较**：\n\n| 维度 | FDE 的典型特点 |\n|---|---|\n| 目标 | 客户工作流产生可验证结果，而不只是交付功能 |\n| 边界 | 从 discovery 到生产采用，范围跨产品、数据和集成 |\n| 产出 | 代码、数据管道、评测、部署方案、操作手册和产品反馈 |\n| 约束 | 需求模糊、时间紧、客户基础设施复杂、利益相关者多 |\n\n- **常见误区**：\n  - 把 FDE 说成“高级售前”：忽略了生产编码和长期运行责任；\n  - 把 FDE 说成“外包开发”：忽略了问题选择、产品反馈和复用能力；\n  - 只强调快：没有安全、质量、可维护性和退出方案。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q1. How is an FDE different from a Backend Engineer, Solutions Architect, or Consultant?**\n\n> \"Oh, I love framing this one! Think of an FDE as sitting right at the intersection of all three—except you're still on the hook for production code and real business outcomes.\n>\n> Here's how I separate them: a backend engineer builds generalized product capabilities over a long roadmap; a solutions architect gives blueprints and best practices; and a consultant focuses on business diagnosis and org alignment. As an FDE, you connect all three in the messy middle—embedding with the customer, clarifying ambiguous workflows, writing the integration or pipeline code, and owning adoption in prod.\n>\n> The two traps I always avoid? Treating it like 'glorified pre-sales' where you never touch production reliability, or acting like a 'custom dev shop' where you say yes to every one-off ask and never feed reusable primitives back to the core product.\""
      },
      {
        "id": "fde30-bilingual-q02",
        "title": "Q2: 为什么想做 FDE，而不是纯产品研发或纯解决方案岗位？",
        "summary": "中文原图要点 + 地道英文口语版：Q2: 为什么想做 FDE，而不是纯产品研发或纯解决方案岗位？",
        "md": "## Q2: 为什么想做 FDE，而不是纯产品研发或纯解决方案岗位？\n\n![Q2: 为什么想做 FDE，而不是纯产品研发或纯解决方案岗位？](/images/fde-guide/q02.png)\n\n- **🧠 图解记忆**：回答应证明岗位匹配，而不是说“FDE 更热门”；\n- **答案要点**：\n  回答应证明岗位匹配，而不是说“FDE 更热门”。建议覆盖：\n  1. 动机：喜欢直接理解用户工作流，并看到代码是否真正被采用；\n  2. 证据：举一个同时包含工程实现、需求澄清和跨团队推进的真实经历；\n  3. 取舍：明确知道 FDE 需要频繁切换上下文、面对不完整信息，部分岗位还需要出差或驻场；\n  4. 长期价值：希望把单个客户中验证过的模式沉淀成平台能力，而不是永远做一次性定制。\n  不要虚构客户经历。没有正式客户项目时，可以使用校内项目、开源协作、内部平台或跨部门交付作为证据，但要准确说明场景。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q2. Why do you want to be an FDE instead of a pure Product/R&D or Solutions role?**\n\n> \"Honestly? I'm wired for the messy last mile—sitting with a real user on Monday, watching where a workflow actually breaks, and shipping the fix into production by Friday.\n>\n> Pure R&D can sometimes feel one step removed from whether users actually adopt what you shipped, while pure advisory roles stop right when things get interesting—when the rubber hits the road in production. In my own background—embedding with 22 local cafés at Bomie and rescuing TikTok Shop's post-BFCM ops—I've loved the full loop: diagnosing the real bottleneck, scoping the build with Engineering, and seeing the metric move in the wild.\n>\n> And look, I'm totally clear-eyed about the trade-off: constant context-switching, incomplete data, and high-pressure client environments. What keeps me energized is taking what works for Customer #1 and turning it into a reusable primitive for Customer #10.\""
      },
      {
        "id": "fde30-bilingual-q03",
        "title": "Q3 ★: 客户第一次会议只说“我们想用大模型降本”，你会问什么？",
        "summary": "中文原图要点 + 地道英文口语版：Q3 ★: 客户第一次会议只说“我们想用大模型降本”，你会问什么？",
        "md": "## Q3 ★: 客户第一次会议只说“我们想用大模型降本”，你会问什么？\n\n![Q3 ★: 客户第一次会议只说“我们想用大模型降本”，你会问什么？](/images/fde-guide/q03.png)\n\n- **🧠 图解记忆**：先理解当前流程，不要直接推荐 Agent 或 RAG；\n- **💡 答案要点**：\n  先理解当前流程，不要直接推荐 Agent 或 RAG。\n  发现框架：\n  1. 用户与任务：谁在什么场景完成什么任务？频率和峰值如何？\n  2. 当前基线：耗时、人工成本、错误类型、返工率和 SLA 是什么？\n  3. 输入与系统：数据在哪里，格式怎样，涉及哪些 API、权限和人工步骤？\n  4. 风险边界：哪些错误可以容忍，哪些必须拦截或人工批准？\n  5. 价值与负责人：谁拥有预算，谁验收，最终用户是否愿意改变工作方式？\n  6. 时间与约束：试点期限、部署环境、合规、数据驻留和采购限制是什么？\n  会议结束前输出一页共识：问题陈述、当前基线、假设、未知项、试点范围、责任人和下一步。若连基线与用户都无法确认，应先做流程调研，而不是承诺效果。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q3 ★. On a first client call, they just say \"We want to use LLMs to cut costs.\" What do you ask?**\n\n> \"Haha, yeah—if I had a dollar for every kickoff call that started with *'we want AI to cut costs,'* right? First rule of FDE: don't pitch an Agent or RAG in minute five when you don't even know what's broken yet!\n>\n> I'd steer the conversation through six quick buckets: First, **users and tasks**—who's doing what, how often, and what do peak spikes look like? Second, **baseline**—what's the current handle time, error rate, and rework cost? Third, **data and systems**—where does the truth live, and what APIs or permissions are we touching? Fourth, **risk boundary**—which mistakes are annoying vs. fireable offenses that need human sign-off? Fifth, **ownership**—who signs off on value, and will frontline users actually change their habit? And sixth, **hard constraints**—timeline, VPC/compliance, and data residency.\n>\n> Before hanging up, I always put a one-pager on the table: problem statement, baseline, assumptions, unknowns, pilot scope, and next steps. If we can't even agree on a baseline, my pitch is a quick workflow audit first—not a blind AI build.\""
      },
      {
        "id": "fde30-bilingual-q04",
        "title": "Q4 ★: 如何从多个候选场景中选择第一个 AI 试点？",
        "summary": "中文原图要点 + 地道英文口语版：Q4 ★: 如何从多个候选场景中选择第一个 AI 试点？",
        "md": "## Q4 ★: 如何从多个候选场景中选择第一个 AI 试点？\n\n![Q4 ★: 如何从多个候选场景中选择第一个 AI 试点？](/images/fde-guide/q04.png)\n\n- **🧠 图解记忆**：可用一个透明的评分表，而不是选择“看起来最炫”的场景\n- **💡 答案要点**：\n  可用一个透明的评分表，而不是选择“看起来最炫”的场景：\n  `候选优先级 = 业务价值 × 可采用性 × 技术可行性 ÷ 风险与交付成本`\n  重点评估：任务频率、当前痛点、数据可得性、结果可评测性、错误后果、系统集成难度、业务负责人和推广路径。\n  第一个试点通常应具备“小范围、反馈快、价值可测、失败可逆”。高风险自动决策、没有历史数据、没有业务 owner 或需要同时改造多个核心系统的场景，不适合作为首个试点。\n  追问：试点容易但价值很小怎么办？把试点看作验证关键假设的实验。它至少要验证一项能降低后续大场景风险的能力，例如权限检索、工具调用可靠性或用户采用，而不是只做一个无后续价值的 Demo。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q4 ★. How do you pick the *first* AI pilot among multiple candidate workflows?**\n\n> \"Ooh, great question—because picking the wrong Pilot #1 can burn six months of trust! I use a super transparent filter rather than chasing whichever demo looks flashiest in a boardroom: **Value × Adoption Readiness × Technical Feasibility, divided by Risk & Delivery Cost.**\n>\n> For a first pilot, I want four things: high frequency, measurable baseline, fast feedback loop, and **reversible failures**. So if a workflow requires rewriting three legacy ERPs, has zero historical data, or triggers irreversible financial actions—that's a hard 'no' for Pilot #1.\n>\n> Now, what if a candidate is easy to ship but small on direct ROI? Totally fine—as long as it de-risks a critical building block for the bigger prize later, like proving permission-aware retrieval or tool-call reliability in prod. A good Pilot #1 buys you trust and architecture leverage, not just a cute demo.\""
      },
      {
        "id": "fde30-bilingual-q05",
        "title": "Q5 ★: 你如何定义 POC 成功，避免“Demo 很惊艳，上线没人用”？",
        "summary": "中文原图要点 + 地道英文口语版：Q5 ★: 你如何定义 POC 成功，避免“Demo 很惊艳，上线没人用”？",
        "md": "## Q5 ★: 你如何定义 POC 成功，避免“Demo 很惊艳，上线没人用”？\n\n![Q5 ★: 你如何定义 POC 成功，避免“Demo 很惊艳，上线没人用”？](/images/fde-guide/q05.png)\n\n- **🧠 图解记忆**：业务结果：处理时间、一次解决率、人工接管量或其他相对当前基线的变化；\n- **💡 答案要点**：\n  成功标准至少包含四层：\n  - 业务结果：处理时间、一次解决率、人工接管量或其他相对当前基线的变化；\n  - 任务质量：按真实任务分层后的正确性、完整性、拒答和严重错误率；\n  - 系统质量：端到端延迟、可用性、失败恢复、单位任务成本；\n  - 采用情况：目标用户覆盖、重复使用、任务完成率、反馈和绕过系统的原因。\n  在开始 POC 前锁定评测集、基线、观察窗口、不可接受失败和 go/no-go 决策人。不要只用“用户觉得不错”或离线平均分验收，也不要事后挑选有利样本。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q5 ★. How do you define POC success so it doesn't become \"great demo, zero production usage\"?**\n\n> \"Look, 'everyone liked the demo' is my least favorite metric—it means nothing if people quietly go back to spreadsheets on Monday!\n>\n> I lock in four layers of success criteria *before* we write a line of code:\n> 1. **Business outcome**: handle time, first-contact resolution, or human handoff volume vs. baseline.\n> 2. **Task quality**: accuracy, completeness, and severe-error rate—sliced by real task types, never just an overall average.\n> 3. **System health**: end-to-end latency, uptime, fallback recovery, and cost per task.\n> 4. **Real adoption**: active user coverage, repeat usage, and *why* users bypass the tool.\n>\n> Crucially, we agree upfront on the eval set, the observation window, what counts as an unacceptable failure, and who owns the go/no-go call. No cherry-picking good examples after the fact.\""
      },
      {
        "id": "fde30-bilingual-q06",
        "title": "Q6: 业务负责人、最终用户和安全团队的诉求互相冲突，怎么推进？",
        "summary": "中文原图要点 + 地道英文口语版：Q6: 业务负责人、最终用户和安全团队的诉求互相冲突，怎么推进？",
        "md": "## Q6: 业务负责人、最终用户和安全团队的诉求互相冲突，怎么推进？\n\n![Q6: 业务负责人、最终用户和安全团队的诉求互相冲突，怎么推进？](/images/fde-guide/q06.png)\n\n- **🧠 图解记忆**：先把“意见冲突”转换成可见的约束和决策权；\n- **💡 答案要点**：\n  先把“意见冲突”转换成可见的约束和决策权：\n  1. 分别记录每方目标、不可妥协项、担心的失败和批准权限；\n  2. 找出共同目标，例如更快处理但不扩大数据访问；\n  3. 提供两个到三个明确方案，写清价值、风险、成本和残余风险；\n  4. 对争议最大的假设做小实验，例如只读、脱敏数据、人工确认的有限试点；\n  5. 由正确的风险 owner 做决定，并留下 decision log。\n  FDE 不应绕过安全团队，也不应把所有分歧无限上升。好的回答会说明何时自己决策、何时需要业务或安全负责人签字。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q6. Business lead, end users, and Security want conflicting things. How do you move forward?**\n\n> \"Oof, yeah—the classic three-way tug-of-war! When three teams are deadlocked, it's usually not a personality clash—it's hidden constraints. My job is to make those constraints and decision rights visible.\n>\n> I start by mapping each stakeholder's non-negotiables, worst-case fears, and who actually holds sign-off authority. Then I anchor everyone on a shared goal—say, cutting handle time *without* expanding data access—and put two or three concrete options on paper with explicit trade-offs and residual risk.\n>\n> For the stickiest disagreement, I propose a small, reversible test—like read-only mode on masked data with human approval. And I never try to 'win' an argument by sneaking past Security; I lay out the options cleanly and let the true risk owner make the call on the record.\""
      }
    ]
  },
  {
    "id": "fde30-sub-2",
    "title": "二、问题拆解与方案设计 (Q7–Q12)",
    "lessons": [
      {
        "id": "fde30-bilingual-q07",
        "title": "Q7 ★: 面对“我们的售后工单太慢”这类开放问题，你如何做 decomposition？",
        "summary": "中文原图要点 + 地道英文口语版：Q7 ★: 面对“我们的售后工单太慢”这类开放问题，你如何做 decomposition？",
        "md": "## Q7 ★: 面对“我们的售后工单太慢”这类开放问题，你如何做 decomposition？\n\n![Q7 ★: 面对“我们的售后工单太慢”这类开放问题，你如何做 decomposition？](/images/fde-guide/q07.png)\n\n- **🧠 图解记忆**：不要从技术组件开始，先建立问题树\n- **💡 答案要点**：\n  不要从技术组件开始，先建立问题树：\n  - **目标：缩短从工单创建到有效解决的时间**\n  - 到达：渠道、峰值、重复工单、信息完整度\n  - 分流：分类、优先级、归属团队、转派次数\n  - 处理：知识查找、系统操作、审批、客户沟通\n  - 等待：排队、跨团队依赖、客户补充信息\n  - 结果：解决、重开、升级、满意度与风险事件\n  接着定位瓶颈：用事件日志计算各阶段时间和返工，不把总周期都归因于客服写回复。选中一个子问题后，再设计数据、产品和 AI 方案，并定义验证与上线方式。\n  面试官观察点：是否主动澄清用户、约束和成功指标；是否能从宽问题收敛到可交付切片；新信息出现时能否调整结构，而不是守着最初方案。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q7 ★. Given an open-ended problem like \"Our support tickets are too slow,\" how do you decompose it?**\n\n> \"Here's the trap: everyone wants to jump straight to 'let's build a support bot!' Instead, I map the end-to-end lifecycle into a simple problem tree: **Arrival → Triage → Handling → Waiting → Resolution.**\n>\n> Why? Because nine times out of ten, teams assume agents type too slowly—when the event logs actually show 60% of the delay is *waiting* on internal approvals, duplicate tickets, or missing customer info at intake.\n>\n> So I slice the timestamps first to isolate the biggest bottleneck. Once we pick the highest-leverage slice—say, stale tracking or fragmented agent screens—*then* I design the data, UX, or AI fix, along with how we'll measure whether resolution time actually drops without spiking reopen rates.\""
      },
      {
        "id": "fde30-bilingual-q08",
        "title": "Q8 ★: 什么时候选择 Prompt、RAG、微调或 Agent？",
        "summary": "中文原图要点 + 地道英文口语版：Q8 ★: 什么时候选择 Prompt、RAG、微调或 Agent？",
        "md": "## Q8 ★: 什么时候选择 Prompt、RAG、微调或 Agent？\n\n![Q8 ★: 什么时候选择 Prompt、RAG、微调或 Agent？](/images/fde-guide/q08.png)\n\n- **🧠 图解记忆**：先按失败原因选择最小方案\n- **💡 答案要点**：\n  先按失败原因选择最小方案：\n  - Prompt / 结构化输出：模型已有所需知识，主要问题是任务说明、格式或少量示例；\n  - RAG：答案依赖私有、更新频繁、需要引用的知识；\n  - 微调：需要稳定改变行为、风格或领域模式，且有高质量训练数据；它不是实时补知识的首选；\n  - Agent / 工具调用：任务需要读取动态状态、执行动作或跨多步系统协作。\n  组合前先建立基线和评测。很多场景只需“检索 + 一次受控生成”，不应为了展示能力引入自主 Agent。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q8 ★. When do you choose Prompting, RAG, Fine-Tuning, or an Agent?**\n\n> \"Honestly, I always pick the simplest tool that fixes the actual failure mode—never an autonomous agent just to sound cutting-edge!\n>\n> Here's my rule of thumb:\n> - **Prompting / structured outputs** when the model already knows the domain, and we just need tighter instructions, formatting, or few-shot examples.\n> - **RAG** when answers depend on private, fast-changing knowledge that *must* be cited and audited.\n> - **Fine-tuning** when we need consistent style, tone, or specialized domain behavior with clean training data—not as a band-aid for fresh facts.\n> - **Agents / tool-calling** only when the workflow genuinely requires reading live state or taking multi-step actions across external systems.\n>\n> Realistically, 80% of enterprise wins come from solid retrieval plus one well-constrained generation step.\""
      },
      {
        "id": "fde30-bilingual-q09",
        "title": "Q9: 客户需求应该做配置、客户扩展、核心产品能力，还是拒绝？",
        "summary": "中文原图要点 + 地道英文口语版：Q9: 客户需求应该做配置、客户扩展、核心产品能力，还是拒绝？",
        "md": "## Q9: 客户需求应该做配置、客户扩展、核心产品能力，还是拒绝？\n\n![Q9: 客户需求应该做配置、客户扩展、核心产品能力，还是拒绝？](/images/fde-guide/q09.png)\n\n- **🧠 图解记忆**：判断时还要考虑数据隔离、升级兼容、测试归属、故障域和谁长期维护\n- **💡 答案要点**：\n  按复用性和耦合度判断：\n\n| 选择 | 适用情况 |\n|---|---|\n| 配置 | 行为差异可由声明式规则表达，不改变核心语义 |\n| 客户扩展 | 价值明确但只与该客户系统或流程相关，可通过稳定接口隔离 |\n| 核心产品 | 多个客户存在相同问题，抽象稳定，长期维护价值高 |\n| 拒绝/改需求 | 违反安全边界、破坏产品方向，或维护成本超过可验证价值 |\n\n  判断时还要考虑数据隔离、升级兼容、测试归属、故障域和谁长期维护。FDE 的职责不是对每个请求说“能做”，而是尽快找到可持续的交付边界。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q9. Should a client ask become Config, a Client Extension, Core Product, or a \"No\"?**\n\n> \"Ooh, this is where FDEs either protect the platform or accidentally create a maintenance nightmare! I judge every ask by **reusability vs. coupling**:\n> - **Config**: if behavior differs via declarative rules without changing core semantics.\n> - **Client extension**: if the value is clear and proven, but strictly tied to one client's legacy system—isolated behind a clean interface.\n> - **Core product**: when multiple clients hit the same friction and the abstraction is stable.\n> - **Push back or say no**: when it breaks security boundaries, pulls the roadmap off-course, or costs more to maintain than the value it generates.\n>\n> My rule is: isolate first, validate across two or three deployments, and *then* promote to core.\""
      },
      {
        "id": "fde30-bilingual-q10",
        "title": "Q10 ★: 设计一个部署在客户 VPC、能访问内部知识和工单系统的企业 AI 助手。",
        "summary": "中文原图要点 + 地道英文口语版：Q10 ★: 设计一个部署在客户 VPC、能访问内部知识和工单系统的企业 AI 助手。",
        "md": "## Q10 ★: 设计一个部署在客户 VPC、能访问内部知识和工单系统的企业 AI 助手。\n\n![Q10 ★: 设计一个部署在客户 VPC、能访问内部知识和工单系统的企业 AI 助手。](/images/fde-guide/q10.png)\n\n- **🧠 图解记忆**：先确认用户、读写动作、数据分类、身份源、模型托管方式、峰值与恢复目标\n- **💡 答案要点**：\n  先确认用户、读写动作、数据分类、身份源、模型托管方式、峰值与恢复目标。\n  高层架构：`企业身份源 → 网关/策略执行点 → 会话编排`（权限感知检索 → 文档与索引 / 工具代理 → 工单 API 读/写分权 / 模型网关 → 批准的模型端点 / Trace & Eval & 审计日志）。\n  必须讲清的边界：\n  - 用户身份贯穿检索和工具调用，不能只在入口鉴权；\n  - 模型端点的网络出口、数据保留和密钥管理；\n  - 写操作使用最小权限、幂等键、参数校验和分级人工确认；\n  - 日志脱敏，敏感内容不能无条件进入 Trace；\n  - 离线评测、影子流量、小范围灰度和可回滚发布；\n  - 模型不可用时降级到搜索、只读或人工流程。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q10 ★. Design an enterprise AI assistant in a client's VPC with access to internal docs and ticketing APIs.**\n\n> \"Okay, before drawing boxes, I'd nail down five quick constraints: who the users are, read vs. write actions, data classification, identity provider, and where the model is hosted.\n>\n> Architecturally, I'd route everything through five layers: **Enterprise SSO/IdP → Policy Gateway → Orchestrator**, branching into **permission-aware RAG**, **scoped ticketing tools**, **an approved model gateway**, and **redacted trace/eval logging**.\n>\n> Three non-negotiables I'd highlight: First, user identity *must* propagate all the way down into vector retrieval and tool calls—never just at login. Second, separate read and write permissions: any state-changing ticket action needs least-privilege, idempotency keys, strict schema checks, and human confirmation for high-impact writes. Third, graceful degradation—if the model endpoint goes down, fall back cleanly to verified search or manual routing.\""
      },
      {
        "id": "fde30-bilingual-q11",
        "title": "Q11 ★: 如何把两周原型推进到可维护的生产系统？",
        "summary": "中文原图要点 + 地道英文口语版：Q11 ★: 如何把两周原型推进到可维护的生产系统？",
        "md": "## Q11 ★: 如何把两周原型推进到可维护的生产系统？\n\n![Q11 ★: 如何把两周原型推进到可维护的生产系统？](/images/fde-guide/q11.png)\n\n- **🧠 图解记忆**：原型验证的是价值假设，生产化要补齐运行责任；\n- **💡 答案要点**：\n  原型验证的是价值假设，生产化要补齐运行责任：\n  1. 列出原型中的硬编码、人工步骤、临时密钥、单点和未处理失败；\n  2. 固化输入输出契约、权限模型和依赖版本；\n  3. 建立代表性评测集、回归门禁和端到端测试；\n  4. 增加超时、重试、幂等、限流、队列、降级和回滚；\n  5. 接入日志、指标、Trace、成本和安全审计；\n  6. 明确 SLO、值班、变更流程、数据回填和客户侧 owner；\n  7. 通过影子、内部用户、有限租户逐步扩大流量。\n  不要把“重写一遍”当成默认答案。先识别哪些原型代码有测试后可以保留，哪些边界必须重构，并用风险排序安排工作。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q11 ★. How do you take a 2-week prototype into a maintainable production system?**\n\n> \"Here's the thing: a prototype proves the *value hypothesis*; productionizing is about owning the *operational reality*.\n>\n> First, I audit every shortcut hiding in the prototype—hardcoded prompts, manual steps, shared API keys, single points of failure. Second, I lock down input/output contracts and permission boundaries. Third, I build a representative eval set and regression gate so changes don't silently break things.\n>\n> Fourth, I add the boring-but-essential resilience layer: timeouts, jittered retries, idempotency, rate limits, fallbacks, and one-click rollback. Fifth, wire up tracing, cost tracking, and redacted audit logs. And finally, define SLOs, on-call ownership, and roll out via shadow traffic and small canary cohorts. You don't need a full rewrite—just refactor the riskiest boundaries first.\""
      },
      {
        "id": "fde30-bilingual-q12",
        "title": "Q12: 客户数据来自多个旧系统，字段冲突、缺失且语义不一致，怎么处理？",
        "summary": "中文原图要点 + 地道英文口语版：Q12: 客户数据来自多个旧系统，字段冲突、缺失且语义不一致，怎么处理？",
        "md": "## Q12: 客户数据来自多个旧系统，字段冲突、缺失且语义不一致，怎么处理？\n\n![Q12: 客户数据来自多个旧系统，字段冲突、缺失且语义不一致，怎么处理？](/images/fde-guide/q12.png)\n\n- **🧠 图解记忆**：把数据问题当作产品问题，而不是只写 ETL；\n- **💡 答案要点**：\n  把数据问题当作产品问题，而不是只写 ETL：\n  - 建立源系统清单、数据 owner、更新方式、延迟和使用权限；\n  - 定义规范数据模型与业务术语，保留 `source`、`ingested_at`、`schema_version` 和 `lineage`；\n  - 用可重放的 `staging → validate → normalize → publish` 流程隔离原始数据；\n  - 为唯一键、枚举、时区、删除语义和迟到数据定义明确规则；\n  - 冲突时不静默猜测：进入隔离区、标记置信度或请求业务确认；\n  - 监控完整率、重复率、新鲜度、分布漂移和对账差异。\n  面试时应主动问：哪个系统是事实源？能否增量同步？删除如何传播？历史数据能否回放？错误修复后如何重算下游索引和评测？\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q12. Client data comes from multiple legacy systems with conflicting, missing, and inconsistent schemas. What do you do?**\n\n> \"Oof, yeah—classic enterprise reality! And honestly, it's a product problem, not just an ETL chore.\n>\n> First, I map the system of record for each field and who owns it. Second, I define a canonical data model with strict lineage—tracking `source`, `ingested_at`, and `schema_version` on every record. Third, I build a replayable `staging → validate → normalize → publish` pipeline so raw data stays untouched.\n>\n> Most importantly: **never silently guess on conflicts.** Conflicting records go to a quarantine queue with confidence flags for business confirmation. And I monitor completeness, duplicates, freshness, and drift—while asking early: can we sync incrementally, how do deletes propagate, and how do we backfill downstream indexes?\""
      }
    ]
  },
  {
    "id": "fde30-sub-3",
    "title": "三、AI 生产系统与评测 (Q13–Q19)",
    "lessons": [
      {
        "id": "fde30-bilingual-q13",
        "title": "Q13 ★: 如何为客户的 AI 工作流设计评测体系？",
        "summary": "中文原图要点 + 地道英文口语版：Q13 ★: 如何为客户的 AI 工作流设计评测体系？",
        "md": "## Q13 ★: 如何为客户的 AI 工作流设计评测体系？\n\n![Q13 ★: 如何为客户的 AI 工作流设计评测体系？](/images/fde-guide/q13.png)\n\n- **🧠 图解记忆**：评测应从业务任务向下拆，而不是只看模型平均分\n- **💡 答案要点**：\n  评测应从业务任务向下拆，而不是只看模型平均分：\n  1. 业务层：任务是否完成、节省了哪一步、人工是否采纳；\n  2. 任务层：按意图、风险、语言、数据来源等切片统计成功和严重失败；\n  3. 组件层：检索召回、工具选择、参数正确性、引用支持度；\n  4. 系统层：延迟、可用性、成本、超时和降级率；\n  5. 安全层：越权、注入、敏感数据、危险动作和拒答行为。\n  先从真实历史样本建立小而可信的黄金集，保存输入、期望、评分规则和来源；自动评分用于规模化，人审用于校准和高风险样本；线上反馈不能直接等同于正确答案。发布时比较候选版本与当前基线，并检查关键切片而非只看总体均值。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q13 ★. How do you design an evaluation system for a client's AI workflow?**\n\n> \"I design evals top-down from the business workflow—never just staring at a single blended model score!\n>\n> I track five layers: **Business outcome** (did the task actually finish and save time?), **Task quality** (sliced by intent, risk tier, and language—because averages hide nasty edge cases), **Component health** (retrieval recall, tool selection, citation grounding), **System health** (latency, cost, timeout rate), and **Safety** (unauthorized access, prompt injection, refusal behavior).\n>\n> Practically, I start small with a curated golden set from real historical sessions, calibrate human reviewers on the rubric, and use LLM-as-a-judge only after it's calibrated against human judgment. Before every release, we compare candidate vs. baseline across every critical slice—no regressions allowed on high-risk buckets.\""
      },
      {
        "id": "fde30-bilingual-q14",
        "title": "Q14 ★: 多租户 RAG 怎样保证文档权限不会泄漏？",
        "summary": "中文原图要点 + 地道英文口语版：Q14 ★: 多租户 RAG 怎样保证文档权限不会泄漏？",
        "md": "## Q14 ★: 多租户 RAG 怎样保证文档权限不会泄漏？\n\n![Q14 ★: 多租户 RAG 怎样保证文档权限不会泄漏？](/images/fde-guide/q14.png)\n\n- **🧠 图解记忆**：权限必须在检索阶段强制执行，不能检索后再让模型“不要引用”\n- **💡 答案要点**：\n  权限必须在检索阶段强制执行，不能检索后再让模型“不要引用”。\n  - 从可信身份源获得 `tenant`、`user`、`group` 和 `resource scope`；\n  - 文档与 chunk 继承可验证的 ACL，并处理权限变更与删除传播；\n  - 查询过滤由服务端策略构造，不能信任客户端传入 `tenant_id`；\n  - 高隔离要求可使用独立索引/数据库/密钥，低隔离方案也要测试越权边界；\n  - 缓存键必须包含权限上下文，防止跨用户命中；\n  - Trace、评测集、导出和运维工具同样执行访问控制；\n  - 用 canary 文档和跨租户攻击用例持续验证。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q14 ★. In multi-tenant RAG, how do you guarantee zero cross-tenant document leakage?**\n\n> \"One hard rule: **permissions must be enforced at retrieval time, never in the prompt!** Telling an LLM 'please don't quote documents this user shouldn't see' is a disaster waiting to happen.\n>\n> Here's the defense-in-depth: derive `tenant`, `user`, and `group` scopes strictly from a trusted identity provider—never trust a client-supplied `tenant_id`. Stamp verifiable ACLs onto every document and chunk, and propagate permission revocations and deletes fast. Construct query filters server-side, include permission context in every cache key so users don't hit someone else's cached answer, and apply the exact same access controls to traces and eval exports. Finally, run canary docs and cross-tenant red-team tests continuously.\""
      },
      {
        "id": "fde30-bilingual-q15",
        "title": "Q15 ★: 高风险 Agent 如何控制幻觉和错误操作？",
        "summary": "中文原图要点 + 地道英文口语版：Q15 ★: 高风险 Agent 如何控制幻觉和错误操作？",
        "md": "## Q15 ★: 高风险 Agent 如何控制幻觉和错误操作？\n\n![Q15 ★: 高风险 Agent 如何控制幻觉和错误操作？](/images/fde-guide/q15.png)\n\n- **🧠 图解记忆**：不要承诺“消除幻觉”，应限制模型能造成的影响；\n- **💡 答案要点**：\n  不要承诺“消除幻觉”，应限制模型能造成的影响：\n  - 把生成内容与确定性业务规则分离；\n  - 工具采用 allowlist、最小权限、严格 schema 和服务端参数校验；\n  - 读操作与写操作分权，高影响写操作需要预览、人工确认或双人审批；\n  - 使用幂等键、金额/数量上限、事务与补偿操作；\n  - 无足够证据时拒答或升级人工，并展示来源；\n  - 对工具轨迹、最终状态和策略违规做评测，而不只评价语言流畅度；\n  - 准备 kill switch、凭据撤销、回滚和事件审计。\n  追问时要根据场景区分风险：总结内部文档与执行退款不能使用同一自主等级。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q15 ★. How do you control hallucinations and bad actions in high-risk Agents?**\n\n> \"Haha, yeah—I never promise to 'eliminate hallucinations,' because that's fantasy! Instead, I **bound the blast radius** of what a model can actually touch.\n>\n> First, separate probabilistic generation from deterministic business rules. Second, lock tools behind an explicit allowlist, least-privilege scopes, and strict server-side parameter validation. Third, split reads from writes: high-impact writes—like issuing refunds or changing account state—require a preview, human veto, or idempotency keys plus hard dollar caps.\n>\n> Fourth, enforce 'cite or abstain': if retrieval evidence is thin, escalate to a human rather than guessing. And always keep a kill switch, credential revocation, and full action-trace audits ready.\""
      },
      {
        "id": "fde30-bilingual-q16",
        "title": "Q16 ★: 客户同时要求更高质量、更低延迟和更低成本，怎么取舍？",
        "summary": "中文原图要点 + 地道英文口语版：Q16 ★: 客户同时要求更高质量、更低延迟和更低成本，怎么取舍？",
        "md": "## Q16 ★: 客户同时要求更高质量、更低延迟和更低成本，怎么取舍？\n\n![Q16 ★: 客户同时要求更高质量、更低延迟和更低成本，怎么取舍？](/images/fde-guide/q16.png)\n\n- **🧠 图解记忆**：先把三个目标变成带优先级的约束，例如关键任务的最低质量门槛、用户可接受的 P95 和单任务成本上限；\n- **💡 答案要点**：\n  先把三个目标变成带优先级的约束，例如关键任务的最低质量门槛、用户可接受的 P95 和单任务成本上限。然后分解端到端数据，避免只优化模型调用。\n  可测试的杠杆包括：请求分类与模型路由、缩短无效上下文、检索和工具并行、缓存稳定结果、流式首 token、批处理离线任务、限制循环步数、为低风险任务使用较小模型。\n  每次只改变少量变量，比较质量切片、P50/P95、失败率和真实账单。若三者不可同时满足，应给客户展示 Pareto 方案并让业务 owner 选择，而不是隐藏质量下降。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q16 ★. A client wants higher quality, lower latency, and lower cost—all at once. How do you trade them off?**\n\n> \"Ooh, the classic 'pick two, they want three' problem! Since you can't maximize all three simultaneously, my first move is turning them into **prioritized constraints**: what's the non-negotiable quality floor, the acceptable P95 latency ceiling, and the max cost per task?\n>\n> Then I look at the end-to-end waterfall—because often the model isn't even the slowest part. We can route simple queries to smaller models, trim bloated context, parallelize retrieval and tool calls, cache stable answers, stream the first token, and cap agent loop steps.\n>\n> Whenever we test a change, we change one or two levers at a time and watch quality slices, P95, and actual unit cost. If all three still can't fit, I show the client the Pareto frontier and let the business owner pick—never silently degrading quality to hit a latency target.\""
      },
      {
        "id": "fde30-bilingual-q17",
        "title": "Q17 ★: 上线后应该怎样观测和定位 AI 系统问题？",
        "summary": "中文原图要点 + 地道英文口语版：Q17 ★: 上线后应该怎样观测和定位 AI 系统问题？",
        "md": "## Q17 ★: 上线后应该怎样观测和定位 AI 系统问题？\n\n![Q17 ★: 上线后应该怎样观测和定位 AI 系统问题？](/images/fde-guide/q17.png)\n\n- **🧠 图解记忆**：需要把一次用户任务关联成端到端 Trace：请求分类 → 检索 → 模型 → 工具 → 最终状态 → 用户反馈；\n- **💡 答案要点**：\n  需要把一次用户任务关联成端到端 Trace：`请求分类 → 检索 → 模型 → 工具 → 最终状态 → 用户反馈`。\n  至少监控：\n  - 流量、成功率、P50/P95/P99、队列和下游错误；\n  - token、模型、缓存、工具调用和单任务成本；\n  - 检索无结果、低支持度、工具参数错误、循环超限和人工接管；\n  - 按客户、版本、意图、语言、风险级别的质量切片；\n  - 配置、Prompt、模型、索引和代码版本。\n  日志要可采样和脱敏。排障顺序是先定位失败层，再用可重放样本复现，最后将真实故障转成回归测试。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q17 ★. How do you observe and debug an AI system once it's live in production?**\n\n> \"You need one correlated end-to-end trace per user task: **Intent Classification → Retrieval → Model Call → Tool Execution → Final State → User Feedback**—with PII properly redacted.\n>\n> On top of standard traffic, error, and P50/P95/P99 metrics, I watch AI-specific signals: token and tool cost per task, empty-retrieval rates, low grounding scores, tool-parameter errors, loop timeouts, and human override rates—sliced by tenant, intent, and version.\n>\n> Crucially, tag every trace with the exact Prompt, model, index, and code version. When something breaks, I isolate which layer failed, replay the exact snapshot locally, fix it, and promote that failure straight into our regression eval set.\""
      },
      {
        "id": "fde30-bilingual-q18",
        "title": "Q18 ★: 模型或 Prompt 升级时，如何避免客户效果回退？",
        "summary": "中文原图要点 + 地道英文口语版：Q18 ★: 模型或 Prompt 升级时，如何避免客户效果回退？",
        "md": "## Q18 ★: 模型或 Prompt 升级时，如何避免客户效果回退？\n\n![Q18 ★: 模型或 Prompt 升级时，如何避免客户效果回退？](/images/fde-guide/q18.png)\n\n- **🧠 图解记忆**：把模型、Prompt、工具定义、检索配置和安全策略都视为版本化依赖；\n- **💡 答案要点**：\n  把模型、Prompt、工具定义、检索配置和安全策略都视为版本化依赖。\n  发布流程可以是：`离线回放 → 关键切片门禁 → 影子流量 → 小比例 canary → 分租户扩大 → 全量`。比较任务质量、严重失败、工具副作用、延迟和成本，任何总体提升都不能掩盖高风险切片回退。\n  保留当前稳定版本、配置快照和一键回滚；外部模型可能发生行为变化，因此关键场景需要定期回放，而不应假设固定模型名称永远等于固定行为。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q18 ★. How do you prevent customer regressions when upgrading a model or Prompt?**\n\n> \"Treat models, prompts, tool schemas, retrieval configs, and safety policies as **versioned dependencies**—never swap a prompt in prod on a Friday afternoon!\n>\n> My release pipeline is: **Offline Replay → Critical-Slice Gate → Shadow Traffic → Small Canary → Phased Tenant Rollout.** A higher overall average score never excuses a regression on a high-risk slice.\n>\n> Keep the last known-good snapshot and a one-click rollback ready. And remember: external model APIs can drift silently under the same model name, so we run scheduled eval replays on core customer workflows even when *we* haven't changed a line of code.\""
      },
      {
        "id": "fde30-bilingual-q19",
        "title": "Q19: 客户要求本地或混合云部署，你会重点确认什么？",
        "summary": "中文原图要点 + 地道英文口语版：Q19: 客户要求本地或混合云部署，你会重点确认什么？",
        "md": "## Q19: 客户要求本地或混合云部署，你会重点确认什么？\n\n![Q19: 客户要求本地或混合云部署，你会重点确认什么？](/images/fde-guide/q19.png)\n\n- **🧠 图解记忆**：网络：是否隔离、允许哪些出口、代理和证书如何管理；\n- **💡 答案要点**：\n  - 网络：是否隔离、允许哪些出口、代理和证书如何管理；\n  - 数据：分类、驻留、加密、保留、删除、备份和跨区限制；\n  - 身份：SSO、工作负载身份、密钥轮换和运维访问；\n  - 计算：GPU/CPU 配额、容量峰值、模型分发和驱动兼容；\n  - 交付：镜像签名、SBOM、漏洞扫描、离线安装和升级窗口；\n  - 运行：客户与供应商各自负责哪些 SLO、告警、值班和事故响应；\n  - 可观测：哪些遥测可出环境，无法出环境时如何提供诊断包。\n  关键是设计“可运营的部署模型”，而不只是给一份 Kubernetes YAML。还要明确空气隔离环境如何更新、许可证如何工作、支持人员如何在最小权限下排障。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q19. A client demands on-prem or hybrid-cloud deployment. What do you verify first?**\n\n> \"Look, the goal isn't handing over a Kubernetes YAML and wishing them luck—it's designing an **operable deployment model**.\n>\n> I verify seven things upfront: **Networking** (air-gapped? allowed egress, proxies, certs); **Data** (residency, encryption, retention, deletion); **Identity** (SSO, workload auth, key rotation); **Compute** (GPU quotas, peak sizing, driver compatibility); **Delivery** (signed images, SBOM, vulnerability scans, offline upgrade cadence); **Operations** (shared SLOs, who's on-call for infra vs. app); and **Observability** (what telemetry can leave the VPC—and if zero, how we collect redacted diagnostic bundles safely).\""
      }
    ]
  },
  {
    "id": "fde30-sub-4",
    "title": "四、编码、数据与现场调试 (Q20–Q25)",
    "lessons": [
      {
        "id": "fde30-bilingual-q20",
        "title": "Q20: 如何在短时间内理解一个陌生代码库并完成修改？",
        "summary": "中文原图要点 + 地道英文口语版：Q20: 如何在短时间内理解一个陌生代码库并完成修改？",
        "md": "## Q20: 如何在短时间内理解一个陌生代码库并完成修改？\n\n![Q20: 如何在短时间内理解一个陌生代码库并完成修改？](/images/fde-guide/q20.png)\n\n- **🧠 图解记忆**：先建立执行路径，而不是从第一行开始读；\n- **💡 答案要点**：\n  先建立执行路径，而不是从第一行开始读：\n  1. 运行测试和最小示例，确认当前基线；\n  2. 找入口、边界接口、数据模型、配置和部署方式；\n  3. 用日志、调用关系和断点追踪一个代表性请求；\n  4. 写下假设和未知项，向维护者提出具体问题；\n  5. 先增加能暴露目标行为的测试，再做最小修改；\n  6. 检查调用方、迁移、并发、错误路径和回滚。\n  如果代码无法运行，应记录环境与错误证据，缩小到最小复现。面试中的 learning/codebase 环节通常也在观察你如何使用文档、验证理解和清楚沟通，而不只是最后是否写完。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q20. How do you quickly understand an unfamiliar codebase and ship a fix?**\n\n> \"I don't read a codebase top-to-bottom like a novel—I trace one execution path!\n>\n> First, run the test suite and a minimal local example to establish a baseline. Second, map the entry points, API boundaries, data models, and config. Third, pick one representative request and trace it end-to-end with logs or breakpoints.\n>\n> Fourth, write down my assumptions and ask the maintainer sharp, specific questions. Fifth, write a failing test that reproduces the exact target behavior *before* making the smallest possible fix—then double-check callers, concurrency, error paths, and rollback safety.\""
      },
      {
        "id": "fde30-bilingual-q21",
        "title": "Q21 ★: 客户正在旁边等待，生产集成突然失败，你如何排查？",
        "summary": "中文原图要点 + 地道英文口语版：Q21 ★: 客户正在旁边等待，生产集成突然失败，你如何排查？",
        "md": "## Q21 ★: 客户正在旁边等待，生产集成突然失败，你如何排查？\n\n![Q21 ★: 客户正在旁边等待，生产集成突然失败，你如何排查？](/images/fde-guide/q21.png)\n\n- **🧠 图解记忆**：确认影响范围、开始时间、近期变更和数据安全风险；\n- **💡 答案要点**：\n  先控制影响，再定位根因：\n  1. 确认影响范围、开始时间、近期变更和数据安全风险；\n  2. 必要时停止写操作、切换降级路径或回滚；\n  3. 用 `request_id`/`trace_id` 判断失败发生在认证、网络、限流、schema、业务逻辑还是下游；\n  4. 比较成功与失败请求，检查配置、凭据、时钟、配额和依赖状态；\n  5. 向客户给出固定节奏的事实更新，不猜测恢复时间；\n  6. 恢复后补数据、核对副作用，并形成根因、修复项和回归测试。\n  高压下仍应保护凭据和客户数据，不能为了“快”把敏感 payload 粘贴到未经批准的外部工具。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q21 ★. The client is watching live, and a production integration suddenly breaks. How do you debug it?**\n\n> \"Oof, high-stakes live fire drill! First rule under pressure: **contain the blast radius before hunting for the root cause.**\n>\n> Step 1: Confirm scope, start time, recent deploys, and any data-safety risk—and if needed, pause writes, flip a fallback, or roll back immediately. Step 2: Grab a `request_id` or `trace_id` to isolate *which layer* failed: auth, network, rate limits, schema mismatch, business logic, or downstream API. Step 3: Diff a failing request against a recent healthy one—checking expired tokens, clock skew, quotas, and dependency health.\n>\n> Throughout, give the client crisp, factual updates on a set cadence—never guess an ETA. And even in a fire drill, never paste sensitive client payloads into unapproved external tools.\""
      },
      {
        "id": "fde30-bilingual-q22",
        "title": "Q22: 实现过程中客户不断改变需求，你会怎样处理？",
        "summary": "中文原图要点 + 地道英文口语版：Q22: 实现过程中客户不断改变需求，你会怎样处理？",
        "md": "## Q22: 实现过程中客户不断改变需求，你会怎样处理？\n\n![Q22: 实现过程中客户不断改变需求，你会怎样处理？](/images/fde-guide/q22.png)\n\n- **🧠 图解记忆**：先区分三种变化：对原需求的澄清、外部约束变化、真正新增范围\n- **💡 答案要点**：\n  先区分三种变化：对原需求的澄清、外部约束变化、真正新增范围。对每次变化说明它影响的成功标准、架构、日期和风险。\n  把交付拆成短切片，保持核心接口稳定，并维护决策日志和可演示增量。若新增需求影响承诺，提供选项：“保持日期并缩小范围”“延后日期”“增加资源但说明协调成本”。不能口头全部接受后让质量和团队加班兜底。\n  面试中的优秀表现不是拒绝变化，而是在变化中保持目标、边界和验证方法清晰。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q22. The client keeps changing requirements mid-implementation. How do you handle it?**\n\n> \"Here's the thing: first, I separate what kind of change it is—is it clarifying an existing requirement, a new external constraint, or genuine scope creep?\n>\n> For every change, I make the impact on success criteria, architecture, timeline, and risk explicit. I deliver in short, demoable slices behind stable core interfaces, and keep a clean decision log. If a new ask breaks our committed date, I give three clear options—never a vague 'we'll figure it out': **hold the date and trim scope**, **shift the date**, or **add resources with explicit coordination overhead**. Saying yes to everything and burning out the team helps nobody.\""
      },
      {
        "id": "fde30-bilingual-q23",
        "title": "Q23: 设计并实现一个接收重复事件的数据摄取接口，怎样保证结果可靠？",
        "summary": "中文原图要点 + 地道英文口语版：Q23: 设计并实现一个接收重复事件的数据摄取接口，怎样保证结果可靠？",
        "md": "## Q23: 设计并实现一个接收重复事件的数据摄取接口，怎样保证结果可靠？\n\n![Q23: 设计并实现一个接收重复事件的数据摄取接口，怎样保证结果可靠？](/images/fde-guide/q23.png)\n\n- **🧠 图解记忆**：先澄清事件是否有稳定 ID、是否允许乱序、更新语义、吞吐、保留期和下游一致性要求\n- **💡 答案要点**：\n  先澄清事件是否有稳定 ID、是否允许乱序、更新语义、吞吐、保留期和下游一致性要求。\n  核心设计：\n  - 接口快速校验并写入持久队列，返回接收状态；\n  - 使用 `(source, event_id)` 作为幂等键，数据库唯一约束是最后防线；\n  - 消费者采用条件 upsert，按 `event_version` 或 `event_time` 处理乱序；\n  - 业务写入与 outbox 放在同一事务，避免状态已变但下游事件丢失；\n  - 暂时错误有限重试，永久错误进入 DLQ 并保留原因；\n  - 提供 checkpoint、重放、对账以及重复/迟到/失败指标。\n  编码时应把“至少一次投递”与“业务效果只发生一次”区分开。对于付款等副作用，还需要下游同样接受幂等键，不能只在入口去重。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q23. Design an ingestion endpoint that receives duplicate events. How do you make it reliable?**\n\n> \"Before jumping into code, I clarify whether events have a stable ID, whether out-of-order delivery is allowed, update semantics, throughput, and downstream consistency needs.\n>\n> Core design: validate fast at the API edge and persist to a durable queue; use `(source, event_id)` as an **idempotency key** backed by a database unique constraint as the last line of defense. Consumers run conditional upserts ordered by `event_version` or `event_time` so stale events don't overwrite fresh state. Keep business writes and the outbox event in the same transaction, send transient errors to bounded retries, and route poison pills to a DLQ—with replay, checkpointing, and reconciliation metrics. Remember: 'at-least-once delivery' only becomes 'exactly-once effect' if downstream side effects also honor the idempotency key.\""
      },
      {
        "id": "fde30-bilingual-q24",
        "title": "Q24: 编写企业 API 同步器时，如何处理分页、限流和部分失败？",
        "summary": "中文原图要点 + 地道英文口语版：Q24: 编写企业 API 同步器时，如何处理分页、限流和部分失败？",
        "md": "## Q24: 编写企业 API 同步器时，如何处理分页、限流和部分失败？\n\n![Q24: 编写企业 API 同步器时，如何处理分页、限流和部分失败？](/images/fde-guide/q24.png)\n\n- **🧠 图解记忆**：使用服务端 cursor，不假设页码在同步期间稳定\n- **💡 答案要点**：\n  一个合格方案应包含：\n  - 使用服务端 cursor，不假设页码在同步期间稳定；\n  - 保存已提交 checkpoint，进程重启后可以继续；\n  - 对超时、429 和可重试 5xx 使用带 jitter 的退避，并尊重 `Retry-After`；\n  - 限制并发和内存，不一次加载全部对象；\n  - schema 校验失败进入隔离区，不能让一个坏对象丢掉整页；\n  - upsert 幂等，并记录 source version、同步批次和 lineage；\n  - token 刷新、权限变化和删除事件有独立处理；\n  - 测试空页、重复页、cursor 失效、限流、半页失败和重启。\n  如果面试要求现场编码，应先实现正确的串行版本和清晰接口，再在有数据支持时增加受控并发。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q24. When building an enterprise API syncer, how do you handle pagination, rate limits, and partial failures?**\n\n> \"A production-grade syncer needs eight guardrails: use server-side **cursors** (never trust page numbers when data mutates mid-sync); persist committed **checkpoints** so restarts resume cleanly; apply **exponential backoff with jitter** on timeouts, 429s, and 5xxs while honoring `Retry-After`.\n>\n> Stream pages with bounded concurrency and memory; quarantine individual schema-invalid records instead of dropping a whole page; make upserts idempotent with lineage; handle token refreshes and delete events explicitly; and write tests for empty pages, expired cursors, rate limits, and mid-page crashes.\""
      },
      {
        "id": "fde30-bilingual-q25",
        "title": "Q25: 如何用 SQL 快速验证客户说的“最近活跃用户下降”？",
        "summary": "中文原图要点 + 地道英文口语版：Q25: 如何用 SQL 快速验证客户说的“最近活跃用户下降”？",
        "md": "## Q25: 如何用 SQL 快速验证客户说的“最近活跃用户下降”？\n\n![Q25: 如何用 SQL 快速验证客户说的“最近活跃用户下降”？](/images/fde-guide/q25.png)\n\n- **🧠 图解记忆**：不要直接写查询\n- **💡 答案要点**：\n  不要直接写查询。先确认“活跃”的事件定义、时区、完整自然日、内部/测试账号、迟到数据和比较周期。\n  核心 SQL 思路：按 UTC 自然日 (`date_trunc('day', event_time AT TIME ZONE 'UTC')`) 统计 `count(DISTINCT user_id)`，过滤 `is_internal = false` 与目标事件类型，对比最近 14 天趋势。\n  然后验证数据管道是否延迟、事件定义是否改版、客户/地区构成是否变化，并按关键维度切片。相关不等于因果；如果下降与一次发布同时发生，还要结合曝光分组、错误率和任务完成漏斗确认。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q25. A client says \"Active users dropped recently.\" How do you verify that with SQL fast?**\n\n> \"Whoa, never write a `COUNT(*)` query before checking definitions! First, confirm what 'active' means (which events), timezone, full complete days vs. partial today, internal/test accounts, late-arriving events, and the comparison window.\n>\n> Then I'd run a clean 14-day daily distinct-user query anchored to complete UTC days and excluding `is_internal = true`. If the drop is real, I check three things before blaming the product: pipeline lag, recent event-tracking changes, and mix shifts by tenant or region. Correlation isn't causation—if it lines up with a release, I check exposure groups, error rates, and funnel drop-offs.\""
      }
    ]
  },
  {
    "id": "fde30-sub-5",
    "title": "五、客户沟通、交付与行为 (Q26–Q30)",
    "lessons": [
      {
        "id": "fde30-bilingual-q26",
        "title": "Q26 ★: 如何平衡一次性客户定制与可复用平台能力？",
        "summary": "中文原图要点 + 地道英文口语版：Q26 ★: 如何平衡一次性客户定制与可复用平台能力？",
        "md": "## Q26 ★: 如何平衡一次性客户定制与可复用平台能力？\n\n![Q26 ★: 如何平衡一次性客户定制与可复用平台能力？](/images/fde-guide/q26.png)\n\n- **🧠 图解记忆**：使用“先隔离、再验证、后晋升”的策略；\n- **💡 答案要点**：\n  使用“先隔离、再验证、后晋升”的策略：\n  1. 通过适配器、插件或配置把客户特有逻辑隔离在稳定接口之外；\n  2. 记录相似需求出现的客户数、共同语义和差异点；\n  3. 当抽象被多个真实场景验证后，连同测试、权限和迁移方案一起进入核心产品；\n  4. 为临时扩展设置 owner、维护期限和退出条件，避免永久分叉。\n  错误的两极是：所有需求都硬编码进核心产品，或为了追求“完美平台”迟迟不向客户交付。FDE 需要用现场交付验证抽象，而不是凭想象抽象。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q26 ★. How do you balance one-off client customization with reusable platform capabilities?**\n\n> \"I follow three words: **Isolate, Validate, Promote.**\n>\n> First, isolate client-specific logic behind adapters, plugins, or declarative config so it never pollutes the core codebase. Second, track how many clients ask for the same semantic pattern and where they differ. Third, only after an abstraction proves itself across two or three real deployments, promote it into core product—complete with tests, permissions, and migration support. And for any temporary extension, stamp an owner and a sunset date on it so it doesn't turn into permanent fork debt.\""
      },
      {
        "id": "fde30-bilingual-q27",
        "title": "Q27: 销售已经向客户承诺了一个你认为无法按期安全交付的功能，怎么办？",
        "summary": "中文原图要点 + 地道英文口语版：Q27: 销售已经向客户承诺了一个你认为无法按期安全交付的功能，怎么办？",
        "md": "## Q27: 销售已经向客户承诺了一个你认为无法按期安全交付的功能，怎么办？\n\n![Q27: 销售已经向客户承诺了一个你认为无法按期安全交付的功能，怎么办？](/images/fde-guide/q27.png)\n\n- **🧠 图解记忆**：先私下与销售核对承诺原文、客户真正目标、日期来源和商业影响，不在客户会议上互相否定\n- **💡 答案要点**：\n  先私下与销售核对承诺原文、客户真正目标、日期来源和商业影响，不在客户会议上互相否定。快速给出风险证据和替代路径，例如：按期交付只读/人工确认版本，完整自动化延后；或缩小用户和数据范围。\n  随后由有决策权的负责人确认范围，并用书面方式同步客户。若涉及安全、合规或不可逆数据风险，不能用商业压力覆盖红线，应明确升级。\n  事后改进售前技术评审、承诺清单和 sign-off 机制。好答案同时保护客户信任、团队关系和安全边界。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q27. Sales promised a feature you know cannot ship safely on time. What do you do?**\n\n> \"Oof, every FDE hits this one eventually! Rule number one: **never contradict Sales in front of the client**—have that conversation privately right away.\n>\n> I verify the exact wording of what was promised, the real customer goal underneath it, and where the date came from. Then I bring evidence of the risk plus a constructive alternative: for instance, hitting the date with a read-only or human-approved V1 while sequencing full automation into Phase 2, or narrowing the initial user cohort.\n>\n> Next, get the right decision-makers to lock scope and communicate cleanly in writing—and never compromise hard security or irreversible-data red lines for commercial pressure. Afterward, fix the process with a lightweight pre-sales technical sign-off checklist.\""
      },
      {
        "id": "fde30-bilingual-q28",
        "title": "Q28 ★: 技术指标达标但用户采用率低，你会怎么办？",
        "summary": "中文原图要点 + 地道英文口语版：Q28 ★: 技术指标达标但用户采用率低，你会怎么办？",
        "md": "## Q28 ★: 技术指标达标但用户采用率低，你会怎么办？\n\n![Q28 ★: 技术指标达标但用户采用率低，你会怎么办？](/images/fde-guide/q28.png)\n\n- **🧠 图解记忆**：先观察真实工作流和漏斗：谁被邀请、谁首次成功、在哪一步退出、是否回到旧工具；\n- **💡 答案要点**：\n  先观察真实工作流和漏斗：谁被邀请、谁首次成功、在哪一步退出、是否回到旧工具。访谈活跃用户、流失用户和一线主管，区分质量、信任、权限、性能、培训和激励问题。\n  常见修复不是继续调模型，而是减少上下文切换、嵌入现有系统、展示来源、提供可编辑草稿、明确人工接管、改善首次使用和让团队负责人重构流程。\n  重新定义采用实验和观察窗口。如果使用产品不会改善业务结果，也要有勇气停止项目，而不是用登录次数包装成功。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q28 ★. Technical metrics look great, but user adoption is flat. What do you do?**\n\n> \"Haha, the classic 'offline A+, real-world F' gap! We hit this exact wall at Bomie when our open prompt box missed 7-day adoption by 40% despite great lab tests.\n>\n> My playbook is: stop tuning the model and start watching real workflows. Trace the adoption funnel—who got invited, who hit first value, where they dropped, and why they bounced back to old tools. Sit with power users, silent churners, and frontline managers.\n>\n> Usually the fix isn't a smarter LLM—it's removing context switches, embedding inside their existing tool, showing citations, offering one-tap templates instead of blank boxes, or fixing team incentives. And if the workflow genuinely doesn't move business outcomes, have the courage to sunset it.\""
      },
      {
        "id": "fde30-bilingual-q29",
        "title": "Q29: 如何向业务高管解释模型能力和风险，而不堆技术术语？",
        "summary": "中文原图要点 + 地道英文口语版：Q29: 如何向业务高管解释模型能力和风险，而不堆技术术语？",
        "md": "## Q29: 如何向业务高管解释模型能力和风险，而不堆技术术语？\n\n![Q29: 如何向业务高管解释模型能力和风险，而不堆技术术语？](/images/fde-guide/q29.png)\n\n- **🧠 图解记忆**：采用“决策—证据—风险—下一步”的结构；\n- **💡 答案要点**：\n  采用“决策—证据—风险—下一步”的结构：\n  1. 先说建议，例如“建议在一个团队上线只读助手，暂不自动执行退款”；\n  2. 用真实任务结果说明能做什么，避免只报通用 benchmark；\n  3. 用一两个具体失败案例解释边界及其业务后果；\n  4. 说明控制措施、残余风险和谁负责批准；\n  5. 给出下一阶段的成功门槛、成本范围和停止条件。\n  不要承诺模型“会学习所以自然变好”，也不要用“AI 有幻觉”作为所有问题的笼统解释。高管需要的是可做决策的信息。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q29. How do you explain model capabilities and risks to executives without drowning in jargon?**\n\n> \"Look, executives don't want a lecture on attention heads—they want to make a decision! I use four beats: **Recommendation → Real-Task Evidence → Concrete Failure Boundary → Next Gate.**\n>\n> For example: *'I recommend launching a read-only copilot for Team A, while keeping refunds human-approved. On 200 real tickets, it cut draft time by 35%, but it misread multi-order edge cases 4% of the time—which would create unacceptable refund leakage. So we're gating refunds behind human review and carrier rules, capping blast radius at 5%, and our go/no-go gate for Phase 2 is under 1% override rate.'*\n>\n> Never promise 'the model will learn over time' and never hide behind 'AI hallucinates.' Give them clear controls and stop conditions.\""
      },
      {
        "id": "fde30-bilingual-q30",
        "title": "Q30 ★: 请讲一个你在模糊、高压项目中承担端到端责任的经历。",
        "summary": "中文原图要点 + 地道英文口语版：Q30 ★: 请讲一个你在模糊、高压项目中承担端到端责任的经历。",
        "md": "## Q30 ★: 请讲一个你在模糊、高压项目中承担端到端责任的经历。\n\n![Q30 ★: 请讲一个你在模糊、高压项目中承担端到端责任的经历。](/images/fde-guide/q30.png)\n\n- **🧠 图解记忆**：使用 STAR，但重点放在判断过程；\n- **💡 答案要点**：\n  使用 STAR，但重点放在判断过程：\n  - Situation：业务目标、用户、约束和当时未知项；\n  - Task：你真正负责的结果与权限，不夸大团队成果；\n  - Action：如何发现问题、排序风险、写代码、协调人员、验证和调整；\n  - Result：使用真实的基线、结果和观察窗口；\n  - Reflection：哪里判断错误、后来补了什么机制、哪些经验被复用。\n  面试官可能追问：“你亲自写了什么？”“谁反对？”“如果再做一次会删掉什么？”“指标为什么能归因于你的方案？”提前准备证据，但只能使用真实经历。\n\n---\n\n## 🎙️ Native Spoken English Script\n**Q30 ★. Tell me about a time you owned an ambiguous, high-pressure project end-to-end.**\n\n> *(Use your **L7 V2 Master Stories** directly here!)*\n> - **For 0→1 / AI Model Boundary**: Use **Bomie Story 1** (*14 days → <48h, 85% repeat; banned LLM matching*) or **Bomie Story 2** (*200 real sessions eval, killed open prompt box, +80% usage, 45%→82%*).\n> - **For Enterprise Escalation / Cross-Org Ops**: Use **Pop Mart / Labubu V2** (*60+ partners, -40% tickets, 20% Eng on-call saved, HITL triage*) or **BFCM Manila V2** (*100K → 0 backlog in 2 weeks, <0.3% refund leakage, code-enforced guardrails*).\n> - **Remember the 4 expected follow-ups**: *\"What did you personally build/write?\"*, *\"Who pushed back?\"*, *\"What would you cut if you did it again?\"*, and *\"How do you prove causality?\"*"
      }
    ]
  }
];

const MOD2_CS_SECTIONS = [
  {
    "id": "fde30-cs-sub-1",
    "title": "Part 1: Live Customer Simulation (CS1–CS5)",
    "lessons": [
      {
        "id": "fde30-cs-cs1",
        "title": "CS1. 需求模糊 — \"We want AI to help our customer support team. What do you suggest?\"",
        "summary": "Customer Sim / Objection Handling: CS1. 需求模糊 — \"We want AI to help our customer support team. What do you suggest?\"",
        "md": "## CS1. 需求模糊 — \"We want AI to help our customer support team. What do you suggest?\"\n\n- **中文要点**：不直接推方案，先确认目标（省时 vs 降本）、量化现状、定位最大耗时环节、建议“先辅助再全自动”、小范围试点管理预期。\n- **🎙️ Native Spoken English**:\n> \"I love the energy—and before I pitch an AI architecture, I want to make sure we solve the right bottleneck.\n>\n> First, what's the #1 goal for you right now: cutting customer response time, or reducing total agent headcount cost? Second, what does your baseline look like—roughly how many tickets a day, and what's your average handle time? Third, when you watch your agents work, where do they actually lose the most minutes—searching across messy docs, or typing the reply?\n>\n> Usually, the fastest win isn't replacing agents on Day 1—it's an **agent-assist copilot** that drafts grounded replies with citations while humans keep the send button. I'd suggest piloting with three high-volume stores or one queue for two weeks, measuring handle time and override rate, and scaling from there.\""
      },
      {
        "id": "fde30-cs-cs2",
        "title": "CS2. 客户不满意 — \"Your last deployment is useless—the AI gets everything wrong!\"",
        "summary": "Customer Sim / Objection Handling: CS2. 客户不满意 — \"Your last deployment is useless—the AI gets everything wrong!\"",
        "md": "## CS2. 客户不满意 — \"Your last deployment is useless—the AI gets everything wrong!\"\n\n- **中文要点**：绝对不说“客户错了”或“模型就这样”。共情 → 要具体反例 → 定位环节（往往是检索或数据新鲜度）→ 跑 Eval 找失效模式 → 约定演示验证。\n- **🎙️ Native Spoken English**:\n> \"First off, I hear your frustration—and if the team can't trust the answers, that's on us to fix. I'm glad you flagged it directly.\n>\n> Can you pull up two or three specific examples where it gave a wrong answer? I want to see whether it's pulling outdated policy docs in retrieval, misunderstanding the user's question, or hallucinating outside our guardrails.\n>\n> Here's what I'll do next: let's take 20 of those real failed queries, run a quick root-cause eval today, and isolate the failure pattern. Once we patch it, I'll jump back on a call with you and your team lead to test those exact cases live before we turn anything back on.\""
      },
      {
        "id": "fde30-cs-cs3",
        "title": "CS3. 客户偏好规则引擎 — \"We're thinking of just using a rules engine—AI is too unpredictable.\"",
        "summary": "Customer Sim / Objection Handling: CS3. 客户偏好规则引擎 — \"We're thinking of just using a rules engine—AI is too unpredictable.\"",
        "md": "## CS3. 客户偏好规则引擎 — \"We're thinking of just using a rules engine—AI is too unpredictable.\"\n\n- **中文要点**：尊重可控性诉求 → 点出纯规则的维护天花板 → 提出混合架构（确定性规则管红线/核心，AI 管长尾/非结构化）→ 用 A/B 对比实验让数据说话。\n- **🎙️ Native Spoken English**:\n> \"Honestly, I respect that instinct—for deterministic workflows, a rules engine is predictable, auditable, and cheap. You shouldn't use AI where simple `if-else` logic already works!\n>\n> Where rules engines usually hit a wall is maintenance: the moment customer phrasing gets messy or edge cases multiply, your team ends up managing thousands of brittle rules.\n>\n> What we've seen work best is a **hybrid boundary**: keep deterministic rules for hard business logic, permissions, and dollar caps, and only use the LLM to handle messy natural-language intake or draft responses inside those guardrails. If you're open to it, we can run a shadow test side-by-side on 500 historical tickets—no production risk—and let the numbers decide.\""
      },
      {
        "id": "fde30-cs-cs4",
        "title": "CS4. 客户强压上线时间 — \"Can you ship this in production in one week?\"",
        "summary": "Customer Sim / Objection Handling: CS4. 客户强压上线时间 — \"Can you ship this in production in one week?\"",
        "md": "## CS4. 客户强压上线时间 — \"Can you ship this in production in one week?\"\n\n- **中文要点**：不生硬说“不可能”→ 拆出 1 周可交付的 MVP 范围 vs 4 周完整版 → 明示风险与客户配合义务 → 给出清晰时间/范围选项。\n- **🎙️ Native Spoken English**:\n> \"We can definitely put a working **V1 MVP** in your hands in one week—as long as we're aligned on what 'one week' safely buys us.\n>\n> In seven days, we can wire up a read-only copilot for one core ticket category with human-in-the-loop review, because that doesn't touch risky write APIs. Full multi-system automation and automated regression gates realistically take closer to three to four weeks.\n>\n> To hit Friday, I'll need one dedicated owner on your side for daily 15-minute UAT checks. So here are your two clean options: ship the scoped read-only MVP next Friday to start collecting real feedback, or take two weeks to include automated guardrails and full integration. Which fits your launch goal better?\""
      },
      {
        "id": "fde30-cs-cs5",
        "title": "CS5. 内部客户需求冲突 — \"Stakeholder A insists on Feature X, Stakeholder B says kill Feature X.\"",
        "summary": "Customer Sim / Objection Handling: CS5. 内部客户需求冲突 — \"Stakeholder A insists on Feature X, Stakeholder B says kill Feature X.\"",
        "md": "## CS5. 内部客户需求冲突 — \"Stakeholder A insists on Feature X, Stakeholder B says kill Feature X.\"\n\n- **中文要点**：不站队 → 各自挖深层动机与担忧 → 锚定共同目标 → 给可配置开关 / 灰度方案。\n- **🎙️ Native Spoken English**:\n> \"I totally get why you're both looking at this differently—and my job isn't to pick a winner, it's to figure out what's driving both perspectives.\n>\n> [Name A], when you push for Feature X, is the main goal speed for your power users? And [Name B], what's the core risk you're worried about—compliance, or cluttering the workflow for new reps?\n>\n> At the end of the day, we both want frontline teams adopting the tool safely. Instead of a binary yes or no, what if we ship Feature X behind a **role-based toggle**—enabled for Team A's pilot cohort with guardrails, and off by default for Team B until we see two weeks of clean data?\""
      }
    ]
  },
  {
    "id": "fde30-cs-sub-2",
    "title": "Part 2: Non-Technical Explainers (OBJ1–OBJ4)",
    "lessons": [
      {
        "id": "fde30-cs-obj1",
        "title": "OBJ1. Explain REST API to a non-technical executive",
        "summary": "Customer Sim / Objection Handling: OBJ1. Explain REST API to a non-technical executive",
        "md": "## OBJ1. Explain REST API to a non-technical executive\n\n- **避坑**：别背 *\"REST is an architectural style over HTTP...\"*\n- **🎙️ Native Spoken English**:\n> \"Think of an API like a waiter at a restaurant. You—the app—tell the waiter what you want from the menu, that's the request. The waiter walks back to the kitchen—your database or server—grabs the exact dish you ordered, and brings it to your table as the response. You don't need to know how the kitchen is wired; you just need a reliable waiter.\""
      },
      {
        "id": "fde30-cs-obj2",
        "title": "OBJ2. Explain SQL vs. NoSQL to a non-technical stakeholder",
        "summary": "Customer Sim / Objection Handling: OBJ2. Explain SQL vs. NoSQL to a non-technical stakeholder",
        "md": "## OBJ2. Explain SQL vs. NoSQL to a non-technical stakeholder\n\n- **🎙️ Native Spoken English**:\n> \"SQL is like a strict Excel spreadsheet—every row follows the exact same columns, which is why we use it for orders, payments, and anything where financial accuracy can't drift. NoSQL is more like a digital folder—you can drop messy logs, chat transcripts, or varying product attributes inside without forcing everything into rigid columns first.\""
      },
      {
        "id": "fde30-cs-obj3",
        "title": "OBJ3. Explain RAG to a client",
        "summary": "Customer Sim / Objection Handling: OBJ3. Explain RAG to a client",
        "md": "## OBJ3. Explain RAG to a client\n\n- **🎙️ Native Spoken English**:\n> \"Instead of letting an AI answer from its blurry internet memory, RAG forces the model to open *your* company's verified binder first, pull the exact policy paragraphs it needs, and write an answer strictly grounded in those pages—with citations you can click and verify.\""
      },
      {
        "id": "fde30-cs-obj4",
        "title": "OBJ4. Explain AI Agents vs. a normal Chatbot",
        "summary": "Customer Sim / Objection Handling: OBJ4. Explain AI Agents vs. a normal Chatbot",
        "md": "## OBJ4. Explain AI Agents vs. a normal Chatbot\n\n- **🎙️ Native Spoken English**:\n> \"A normal chatbot only talks—it gives you advice, and you still have to do the work. An AI Agent actually has hands: inside strict permissions, it can look up an order status, check shipping logs, draft a refund, or update a ticket across your systems.\""
      }
    ]
  },
  {
    "id": "fde30-cs-sub-3",
    "title": "Part 3: Commercial & Trust Objections (OBJ5–OBJ10)",
    "lessons": [
      {
        "id": "fde30-cs-obj5",
        "title": "OBJ5. \"Why pay you when we can just write prompts ourselves?\"",
        "summary": "Customer Sim / Objection Handling: OBJ5. \"Why pay you when we can just write prompts ourselves?\"",
        "md": "## OBJ5. \"Why pay you when we can just write prompts ourselves?\"\n\n- **🎙️ Native Spoken English**:\n> \"Honestly, writing a prompt that works once on a Tuesday afternoon is easy—it's like writing a quick email. The hard part is making it work 99% of the time across 10,000 messy real customer inputs, connecting it safely to your permissions and APIs, and catching silent regressions when models update. You're not paying us for clever sentences—you're paying us to skip six months of production trial-and-error.\""
      },
      {
        "id": "fde30-cs-obj6",
        "title": "OBJ6. \"AI is way too expensive for us.\"",
        "summary": "Customer Sim / Objection Handling: OBJ6. \"AI is way too expensive for us.\"",
        "md": "## OBJ6. \"AI is way too expensive for us.\"\n\n- **🎙️ Native Spoken English**:\n> \"Fair point—inference isn't free, so it only makes sense if the unit economics are crystal clear. Let's do quick math on your floor: if you have 50 agents and our workflow trims 25–30% of repetitive lookup time, that's roughly 12 to 15 full-time equivalents freed up for complex escalations. Plus, we route simple queries to cheaper, faster models so you're not paying frontier-model prices for basic FAQ lookups.\""
      },
      {
        "id": "fde30-cs-obj7",
        "title": "OBJ7. \"We don't trust AI—it's not secure.\"",
        "summary": "Customer Sim / Objection Handling: OBJ7. \"We don't trust AI—it's not secure.\"",
        "md": "## OBJ7. \"We don't trust AI—it's not secure.\"\n\n- **🎙️ Native Spoken English**:\n> \"Security shouldn't be an afterthought—it's our first gate. Four concrete things we put in place before touching live data: first, PII redaction before logs or prompts leave your boundary; second, VPC or zero-data-retention model endpoints; third, permission checks enforced at retrieval time so users never see docs they don't own; and fourth, human approval plus audit logs on every high-risk write action.\""
      },
      {
        "id": "fde30-cs-obj8",
        "title": "OBJ8. \"We tried AI before and it didn't work.\"",
        "summary": "Customer Sim / Objection Handling: OBJ8. \"We tried AI before and it didn't work.\"",
        "md": "## OBJ8. \"We tried AI before and it didn't work.\"\n\n- **🎙️ Native Spoken English**:\n> \"I hear that a lot—and honestly, a lot of early AI pilots failed for good reasons. Walk me through what happened: what workflow did you test, and where did it break? Nine times out of ten, teams either handed an open prompt box to busy users, skipped evaluation on real messy data, or tried to automate the hardest edge case first instead of starting with a bounded, high-frequency win.\""
      },
      {
        "id": "fde30-cs-obj9",
        "title": "OBJ9. \"How are you different from just buying ChatGPT?\"",
        "summary": "Customer Sim / Objection Handling: OBJ9. \"How are you different from just buying ChatGPT?\"",
        "md": "## OBJ9. \"How are you different from just buying ChatGPT?\"\n\n- **🎙️ Native Spoken English**:\n> \"ChatGPT is a brilliant general-purpose tool—like buying a blank spreadsheet. What we build is wired directly into your live systems, permissions, compliance rules, and evaluation guardrails so your team gets reliable, auditable business outcomes out of the box rather than copying and pasting between browser tabs.\""
      },
      {
        "id": "fde30-cs-obj10",
        "title": "OBJ10. \"Can we get a free pilot / trial first?\"",
        "summary": "Customer Sim / Objection Handling: OBJ10. \"Can we get a free pilot / trial first?\"",
        "md": "## OBJ10. \"Can we get a free pilot / trial first?\"\n\n- **🎙️ Native Spoken English**:\n> \"We're big believers in proving value on your real data before asking for a full rollout. Instead of an open-ended free trial where nobody commits resources, let's scope a tight **2-week, fixed-goal pilot** on one workflow—with clear baseline metrics and a mutual go/no-go gate at the end. If it clears the bar we agreed on, we move to production; if not, we part as friends.\""
      }
    ]
  },
  {
    "id": "fde30-cs-sub-4",
    "title": "Part 4: 5 Smart Questions to Ask the Interviewer (Reverse Questions)",
    "lessons": [
      {
        "id": "fde30-cs-reverse-qs",
        "title": "5 Smart Reverse Questions (反问面试官)",
        "summary": "5 个高情商 FDE/FDPM 反问问题 + 3 个避坑红线",
        "md": "## Part 4: 5 Smart Questions to Ask the Interviewer (Reverse Questions)\n\n1. *\"What does the typical handoff look like between your FDE/FDPM team and core Product/Engineering once a custom client primitive proves reusable?\"*\n2. *\"On your recent customer deployments, what's been the biggest surprise—model quality, dirty enterprise data, or frontline user adoption?\"*\n3. *\"How do you measure success for an FDPM in the first 6 months?\"*\n4. *\"How much of the team's time goes into greenfield discovery vs. hardening and scaling existing deployments?\"*\n5. *\"Where do you feel your current eval or guardrail tooling still has the biggest gap?\"*\n*(Avoid: \"How many hours do you work?\", \"What's the comp?\", or \"Did I pass?\")*"
      }
    ]
  }
];

export const FDE_30_COURSE: CourseSyllabus = {
  role: 'fde-30-guide',
  editionBadge: 'FDE 30',
  heroTitle: 'FDE 30 高频面试图册（中英合璧）',
  heroTitleStyle: { fontFamily: 'sans', fontSize: '2xl' },
  heroSubtitle: '每题上方为飞书高清原图 + 中文要点（快速理解），下方紧接北美 Staff/Principal 英文口语版（直接开口背诵，★ 为核心 17 题）。',
  highlights: [
    '30/30 原图 + 中文要点',
    '每题下方直出地道英文口语版',
    '核心 17 题 ★ 优先标记',
  ],
  modules: [
    {
      id: 'fde30-mod-unified',
      title: 'Q1–Q30 中英双语图解精讲（原图 + 中文要点 + 英文口语）',
      description: '上方图解与中文要点快速理解逻辑，下方地道英文口语脚本直接开口练习。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: UNIFIED_SECTIONS.map((sub) => ({
        id: sub.id,
        title: sub.title,
        titleStyle: DEFAULT_SUBSECTION_STYLE,
        lessons: sub.lessons.map((l) => makeLesson(l.id, l.title, l.summary, l.md)),
      })),
    },
    {
      id: 'fde30-mod-cs',
      title: '模块二：Customer Sim 与客户异议实战（15 题中英双语）',
      description: '精选自《50+ 真实 FDE 面试题》最高增量部分：客户模拟 5 连击 + 非技术通俗解释 + 商业异议处理 + 5 个反问问题。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: MOD2_CS_SECTIONS.map((sub) => ({
        id: sub.id,
        title: sub.title,
        titleStyle: DEFAULT_SUBSECTION_STYLE,
        lessons: sub.lessons.map((l) => makeLesson(l.id, l.title, l.summary, l.md)),
      })),
    },
  ],
  published: true,
  updatedAt: '2026-12-06T00:22:00Z',
};
