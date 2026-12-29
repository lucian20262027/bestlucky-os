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
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:#6E32F5;text-decoration:underline;font-weight:500;">$1</a>'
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
      out.push(`<h2 style="margin:22px 0 10px;font-size:18px;font-weight:700;color:#111118;">${inlineMd(line.slice(3))}</h2>`);
      i++;
      continue;
    }

    if (line.startsWith('### ')) {
      out.push(`<h3 style="margin:22px 0 10px;font-size:15.5px;font-weight:700;color:#4C1D95;border-bottom:1px solid #EFEAFD;padding-bottom:5px;">${inlineMd(line.slice(4))}</h3>`);
      i++;
      continue;
    }

    if (line.startsWith('#### ')) {
      out.push(`<h4 style="margin:24px 0 12px;padding:8px 14px;background:#F4F0FF;border-radius:8px;font-size:14.5px;font-weight:700;color:#4C1D95;">${inlineMd(line.slice(5))}</h4>`);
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
        items.push(`<li style="margin:6px 0;">${inlineMd(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ul style="margin:10px 0;padding-left:20px;list-style:disc;line-height:1.72;">${items.join('')}</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li style="margin:6px 0;">${inlineMd(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ol style="margin:10px 0;padding-left:22px;list-style:decimal;line-height:1.72;">${items.join('')}</ol>`);
      continue;
    }

    const trimmed = line.trim();
    const isQuestionHeader = /^\*\*Q\d+\s*[·.]/.test(trimmed);
    out.push(
      isQuestionHeader
        ? `<p style="margin:20px 0 6px;line-height:1.65;color:#111118;font-size:15px;">${inlineMd(trimmed)}</p>`
        : `<p style="margin:8px 0;line-height:1.72;color:#1F2430;">${inlineMd(trimmed)}</p>`
    );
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
      id: 'fde30-mod0-field-stories',
      title: 'Module 0 · FDE/FDPM 六大主题主答 + BOMIE 深挖',
      description: '最终定稿：S1–S6 负责主题开场，0B 负责 BOMIE 6 切片深挖追问，0 号总控台统一时间线与指标口径。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'fde30-mod0-sub-success',
          title: '一、总控台 & Bomie 6 切片深挖卡',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            {
              id: 'fde30-mod0-s0-master',
              title: '0 · 总控台：6 张底层故事卡 + 指标口径与技术防雷表 ★',
              summary: '1 卡对应 1 主题（S1–S6 零撞车）、数字分母口径、3 大技术追问底牌',
              md: `## 0 · 总控台：6 张底层故事卡 + 指标口径与技术防雷表

> **极简记忆法**：把原本 10 题正式收束为 **6 个不撞车的主题故事（\`S1–S6\`）**，**1 张底层卡片 = 1 个核心主题**！首答保持 **65–75 秒口语节奏**，面试官追问细节时，直接从下面 3 张表调取事实、口径与技术底牌。

---

### 一、6 张底层故事卡 → 1 对 1 映射 \`S1–S6\`（覆盖全部 10 类高频问法）

| 故事 | 底层故事卡 | 真实事件与核心决策 | 覆盖的所有面试问法 |
|---|---|---|---|
| **S1** | **Card A · 完整交付与复用** | **Bomie 0→1（早期门户受挫后重置）**：先人工陪跑砍出窄范围 → 规则与 LLM 分离 → QR 入口 + 1 页交接 → 美容院用配置模板复用；\`14d → <48h\`，85% 复购 | 最成功交付、模糊需求拆范围、防 Scope Creep、撤场交接、产品化复用 |
| **S2** | **Card B · 现场采用阻力** | **Bomie 早期门户上线 2 周（与 S3 同源，侧重诊断）**：技术正常但店员不登录 → 站柜台观察发现多屏过载 + 店长怕担责 → 砍额外登录改收银台 QR + 一键审批 | 部署最大难点、用户为什么不用、现场观察与同理心 |
| **S3** | **Card C · 早期误判复盘** | **Bomie 早期全自动试点（与 S2 同源，侧重自身误判）**：没先跑人工试点直接闷头写 2 周门户 → 缺一线价值与审批门禁导致返工 → 改为先做 48h 人工试点再建 | 失败经历、错判客户准备度、自我反思 |
| **S4** | **Card D · 跨组冲突与破局** | **TikTok Shop 监管波动期**：找最挑刺的 Ops 收例外清单并共管升级规则，保准时上线零中断；*（可选追问延伸：Shopify 43%→67% / 数据孤岛）* | 无实权推变革、一线抵触、跨部门对齐 |
| **S5** | **Card E · 自动化边界与合规** | **Bomie 托管/FTC 为主（TikTok SAIO 为辅）**：*"再像样的模型回答也不能直接把钱转走"*；可执行约束入代码 + 区分检查与付款执行 + 影子回放 | 自动化边界、法务/安全/隐私卡脖子、何时不用 AI |
| **S6** | **Card F · 质量评估与 Day-2 运维** | **Bomie 200 条对话基线 + 规则周变**：*"过了硬规则的文案照样可能没用"*；Prompt 当发版 + 5% Shadow + Monthly Cleanup；*（可选追问延伸：Rule of Three）* | Evals 怎么建、Day-2 运维、模型升级与回滚 |

---

### 二、核心数字口径防雷表（防追问“分母是多少？”）

| 数字 | 真实口径与边界（被追问时这样答） | 注意避免的坑 |
|---|---|---|
| **\`14 天 → <48 小时\`** | 指商家发布需求到**首条达人内容确认对接（matched & confirmed）**的周期（22 店试点均值，含人工匹配提速） | 英文统一说 *matched and confirmed*，别说 *campaign live* |
| **\`85% 复购率\`** | 指完成首轮试点体验的商户中，在**后续试点观察周期（建议自填实际窗口，如 30/60 天内）**继续发起至少一次活动的比例 | 明确是试点期小样本观察指标与具体时间窗 |
| **\`200 条真实交互\`** | 从早期真实商家/达人对话中抽样标注的**离线基准集**（含边界脏数据） | 留出一部分做 Holdout，不拿全部调 Prompt |
| **\`43% → 67%\`（TikTok）** | 指 **Shopify 渠道卖家**在自助建联到完成商品/资质校验阶段的完成率提升（H1 窗口） | 说明是自助门户 + Looker 诊断共同贡献 |
| **\`>90% 留存\`（TikTok）** | 监管波动期大盘达人留存指标；**不能说**单靠一次跨组对齐就独自贡献了 90% | 正确表述：对齐动作避免了运营中断，支撑了整体留存稳定 |

---

### 三、3 个高频技术追问底牌（首答不展开，追问再亮剑）

1. **“Python 真能保证 FTC 合规吗？”**
   - **底牌**：代码不能替代法律判断（视频口播/画面显著度仍需合规规范），但 Python 可以做**确定性兜底门禁**——强制检查披露标签、必填声明字段、拦截未勾选合规项的发布请求，并把高风险内容送入人工审批。
2. **“QR 去掉登录，那权限和付款安全怎么控？”**
   - **底牌**：不是“零鉴权”，而是**把重账号密码登录简化为绑定商户专属 Token / 店内设备会话的快捷入口**；读取和审批仍严格按 \`merchant_id\` 隔离，涉及资金与放款必须二次确认。
3. **“5% Shadow 和回滚到底怎么配合？”**
   - **底牌**：**发版前**靠离线回归集拦住明显退化；**新模型上线期**用 5% Shadow 在后台静默对比轨迹（不返回给真实用户）；**线上发现质量下滑**则回滚 Prompt/模型配置——但已执行的外部发送或付款无法靠回滚撤销，因此高危写操作必须前置 HITL 门。`,
            },
            {
              id: 'fde30-mod0-s0b-bomie-slices',
              title: '0B · Bomie 单项目 6 切片深挖库（45s 切片 + 5 维硬核追问底稿）',
              summary: '专防面试官揪着 Bomie 连环追问：6 个 45s 切片 + 备选方案/数据流转/失败边界/口径/个人分工',
              md: `## 0B · Bomie 单项目 6 切片深挖库（追问弹药库）

> **定位**：\`S1–S6\` 负责 65 秒开场；当面试官听完后**继续揪着 Bomie 追问底层细节**，直接从下面对应切片调取 **备选方案、数据流转、失败处理、指标口径、个人贡献**。

---

### 切片 1 · 找对问题（Scoping：做什么）
> *"At Bomie, merchants wanted an easier way to work with local creators. 'Automate the whole thing' sounded attractive, but it didn't tell us where to start. So I ran matches manually first across 22 cafés and 48 creators to see where the back-and-forth happened. That helped me narrow the first workflow—intake, matching, review, and handoffs—cutting getting a creator matched and confirmed from about two weeks to under 48 hours."*
- **放弃的备选方案**：放弃“一上来就做全自动 AI 议价+自动签约”，因为早期商家连目标和预算都没标准化，自动签约只会放大误匹配纠纷。
- **请求与数据流转**：商家输入需求 → Python 校验必填约束（预算/档期/品类） → LLM 生成匹配推荐与 30s 脚本 → 人工确认 → 发出达人邀约与托管任务。
- **失败边界**：若商家输入缺关键字段，不直接送给 LLM 猜，先拦截并提示补全。
- **指标口径与个人贡献**：14 天 → <48h 指 22 店试点中“商家提交需求到首条内容确认对接”的平均周期；**我个人完成**人工陪跑、流程拆解、规则设计与全部核心代码/脚本实现。

---

### 切片 2 · 采用失败（Adoption：为什么没人用）
> *"An early mistake at Bomie was assuming a clean portal would make the workflow easier. The product worked, but two weeks later people still weren't logging in. So I went behind the counter and watched—staff already had multiple systems competing for attention. We removed the extra login and moved the entry point to a QR code by the register, while keeping controls around sensitive actions. Now I want to see someone use a workflow during a busy day, not just nod in a demo."*
- **放弃的备选方案**：放弃“给店长发邮件提醒”和“安排集中培训”，因为午高峰收银台根本没时间切后台，培训无法解决操作摩擦。
- **权限与流转**：QR 并非零鉴权，而是绑定商户专属 Token / 店内设备会话的快捷入口；浏览与确认按 \`merchant_id\` 隔离，涉及放款仍须二次确认。
- **失败边界**：若扫 QR 后长时间未确认或参数异常，任务保留在待确认队列，不自动放行。
- **行为证据与个人贡献**：改动后看三项行为——现场发起率、任务完成率与跨周重复使用率；**我个人**驻店观察收银台痛点并完成前端入口与鉴权简化。

---

### 切片 3 · 自动化边界（Authority：自动化到哪里）
> *"At Bomie, I had to decide how much authority to give the AI. Matching creators and drafting scripts were great for flexibility, but budgets and payouts needed tight control—**a convincing model response shouldn't be enough to move someone's money**. So we separated them: the model generated suggestions, while budget and payout rules lived in code with human approval and disclosure checks."*
- **放弃的备选方案**：放弃“让 Agent 直接调用 Stripe 放款工具”，因为概率模型一旦幻觉或被注入，资金损失不可逆。
- **状态流转与防重付**：任务状态严格走 \`draft → pending_approval → approved → paid\`；每次放款请求绑定唯一 \`idempotency_key\` 拦截重复点击，若请求超时先查上游交易状态再决定是否重试；审批通过后若金额/收款方参数变动则状态失效，必须重新审批。
- **控制边界**：Python 检查预算上限与必填披露标签是否存在；但视频口播是否自然、画面是否显著仍由人工抽检判断。
- **个人贡献**：**我个人**设计状态机边界、Python 校验规则与幂等放款门禁。

---

### 切片 4 · 质量与上线（Evals：怎样判断质量）
> *"At Bomie, I didn't want our quality standard to be whoever saw the best demo. We took 200 real merchant and creator conversations to build an evaluation baseline for matching and scripts. I treated that separately from hard rules—**a script could pass a required check and still be unhelpful**. Those examples made every release discussion concrete: what got better, what got worse, and what still blocked launch."*
- **放弃的备选方案**：放弃“纯人工拍脑袋看几个好例子就上线”，以及“只用单一总分平均数验收”（容易掩盖高危错误）。
- **样本与评分流转**：200 条覆盖常规饮品活动、模糊描述、超预算和边界脏数据；硬规则（JSON 格式/预算/必填标签）用 Python 自动判，语义有用性用人工 + Rubric 抽检对照；调试集与独立检验集分开，防止刷题过拟合。
- **失败拦截条件**：**在 200 条指定评估集上观察到硬约束违反率为 0 才作为发布门槛**（不代表线上永远零错误）；语义表达瑕疵可在人工审批下带限制灰度。
- **个人贡献**：**我个人**抽样整理标注集、编写自动化校验脚本并做核心 Rubric 评审。

---

### 切片 5 · 上线后运维（Day-2 Ops：上线后怎么办）
> *"Once Bomie was in use, we had to keep the workflow reliable as business rules, prompts, and models changed. I treated those changes like releases—versioned, with regression checks against real interactions before shipping. For model upgrades, we used shadow testing on a sample of live requests in the background so users kept seeing the stable version while we checked the new one, with fallback or human handoff when needed."*
- **放弃的备选方案**：放弃“直接在线上改 Prompt 观察用户骂不骂”，以及“新模型发布当天全量切换”。
- **Shadow 与写操作隔离**：代码、Prompt、模型 ID 与行业配置均做版本绑定；Shadow 仅在只读建议路径后台静默对比输出，**严格屏蔽任何真实发信或 Stripe 写操作**。
- **恢复与降级边界**：离线回归不通过直接阻止发布；线上发现异常立即回滚 Prompt/模型配置，并切向备用模板或人工接管——但已执行的外部发送不可通过版本回滚撤销，因此高危写操作必须前置 HITL 门。
- **个人贡献**：**我个人**搭建版本回归流程、Shadow 对比逻辑与降级模板。

---

### 切片 6 · 产品化（Productization：如何跨行业复用）
> *"When Bomie expanded from cafés to beauty salons, we had to decide how much needed a separate build. The businesses were different, but the core workflow—intake, matching, review, handoffs—was familiar. We kept those shared capabilities and put industry-specific differences into configuration templates. Each vertical teaches you where the product is too rigid, and where a one-off request points to something reusable."*
- **放弃的备选方案**：放弃“为美容院复制一套独立代码库”，也放弃“把所有行业特殊合规词硬编码进主流程”。
- **2 个真实配置差异**：① **合规红线词库不同**（咖啡店查过敏原/FTC 声明；美容院重点拦截“医疗疗效夸大承诺”）；② **交付物与履约窗口不同**（咖啡店当天到店核销 QR；美容院多为预约制与套餐分期）。
- **生效与经济账**：复用的是公共编排流程、状态机与托管校验代码，新行业仍须加载独立配置模板并跑对应的配置校验与 Eval 集；**我个人**抽象出核心配置 Schema 并完成美容院模板迁移。`,
            },
          ].map((l) => makeLesson(l.id, l.title, l.summary, l.md)),
        },
        {
          id: 'fde30-mod0-sub-stories',
          title: '二、6 大主题核心故事（S1–S6 完整口语版 + 附件）',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            {
              id: 'fde30-mod0-s1',
              title: 'S1 · 端到端交付、范围控制与交接复用（Card A：Bomie 主线） ★',
              summary: '覆盖：最成功交付、模糊需求拆范围、防 Scope Creep、Handoff 交接、跨品类复用',
              md: `## S1 · 端到端交付、范围控制与交接复用（Card A：Bomie 主线）

**How Interviewers Ask This**:
- *"Walk me through your most successful FDE / AI deployment end-to-end. What made it work?"*
- *"How do you scope a vague 'automate everything' ask, prevent scope creep, and hand off cleanly?"*

> **📌 中文答题锚点**：① **先人工拆窄范围**：Bomie 22 店 / 48 达人先人工跑通，签一页纸边界（写明不做什么 + 统一指标口径）与 Stop Line；② **规则与 AI 分工**：Python 管预算/托管/合规门禁，LLM 写脚本并拿 200 条真实交互压测；③ **轻入口 + 1 页交接 + 复用**：QR 嵌收银台 + 留 1 页运行手册给店内 Owner；\`14d → <48h\`（85% 复购），扩美容院只换配置模板。

**🎙️ Full Spoken English Answer (~65–75s)**:
> "My favorite end-to-end deployment win was turning **Bomie AI** into a real self-serve product after an early portal stumble.
>
> Merchants came in saying, 'Automate the whole creator process'—which sounds great, but doesn't tell you where to start. After an early portal didn't get traction, I stepped back and ran matches manually first across 22 cafés and 48 creators to see where things actually stalled. We locked a simple one-page scope with clear guardrails: reversible tasks ran automatically, while anything touching money or legal disclosures waited for human review.
>
> We put budgets and payouts in plain Python code, used the AI only for matching and 30-second scripts, and moved the daily entry point to a simple register QR. Getting a creator matched and confirmed dropped from about two weeks to under 48 hours, with 85% of merchants coming back. Before stepping back, I left each owner a one-page cheat sheet—and when we expanded to beauty salons, we didn't rebuild the core flow, just swapped the rules template."

**⚡ Likely Follow-ups**:
- **How do you show this at larger enterprise scale? (TikTok Shop)**
  > "At **TikTok Shop**, I used the same loop at massive scale: diagnosed where 100K Shopify sellers dropped off, built a self-serve portal with Looker tracking, and lifted onboarding from 43% to 67%—alongside a GenAI Ads Assistant that boosted repeat campaigns by 25% and cut support tickets by 22%."
- **What if a client keeps adding requests mid-sprint (Scope Creep)?**
  > "I never say 'no' flatly—I show the trade-off on paper: 'We can add X this week if we push Y out, or save X for right after Friday's launch.'"

---

### 🎯 模拟复盘铁律（2026-12-29 实战暴露出的核心规则）
> **追问后的第一句话，必须先直接给出答案（先补信息缺口），再补背景！**
> - 问“谁做的”，先报具体职责（工作流、Python 规则、AI 匹配/脚本、QR 入口、驻店观察），不停在 *"As a founder I did everything"*；
> - 问“怎么验证”，先说 **\`admin code\`** 机制，不要重背整段 \`S2\` 采用故事；
> - 去掉每句开头的 *"That's a good question"*，短停半秒直接答；
> - 诚实区分**已实现事实** vs **\`[实现/指标待补]\`**（需回代码/日志确认：前端/数据库/模型、85% 复购窗口与分子分母、200 条 Holdout 拆分、Stripe 付款对象与幂等保存、Admin Code 发放/存储/撤销）。

---

### 🔥 实战 5 连击示范：QR 与 Admin Code 权限深挖
1. **Which parts did you personally design and implement?**
   > "I built the initial version myself. That included the workflow, the Python rules for budgets and payouts, the AI matching and script generation, and the QR entry point. I also did the merchant discovery and watched people use it in the cafés. So I was responsible for both building it and figuring out why people weren't using it."
2. **What happened after a merchant scanned the QR code?**
   > "Scanning the QR code opened a lightweight version of Bomie, where merchants could see the promotional page and access the creator-marketing workflow. But opening the app didn't give them unrestricted access. Sensitive information and payouts required an additional admin-code check."
3. **If someone photographed the QR code and opened it on another phone, what could they do?**
   > "They could open the promotional page. The QR code itself wasn't proof that they were the merchant. To access sensitive information or approve a payout, they would still need the admin code assigned to that merchant."
4. **What additional verification was required?**
   > "We used a merchant-specific admin code. Before accessing sensitive features, the person had to enter the code assigned to that merchant. That was separate from the AI controls: the code checked access, while budget rules and approval controlled what could execute."
5. **How did that confirm the person approving a payout was authorized?**
   > "In that implementation, authorization depended on having the merchant's assigned admin code. It was a code-based check, rather than independently verifying the person's identity. So the important assumption was that the code stayed with the authorized merchant—I wouldn't describe the code alone as proof that the person was the owner."

---

### 📚 S1 延伸追问 30 题（先练：\`1, 4, 6, 13, 16, 17, 20, 23, 27, 30\`）

#### 一、客户问题与产品判断 (Q1–Q5)

**Q1 · Why did this need AI? Why not just automate the workflow?**
> "It was a mix of both. Budgets, approvals, and payouts were rules-based. Matching creators and drafting scripts involved more judgment and language, so that's where we used AI. I didn't want a model making decisions that straightforward code could handle more predictably."

**Q2 · What did you deliberately leave out of the first version?**
> "Fully automated negotiation and contracting. That would have added too much uncertainty before we understood the workflow. I focused on intake, matching, review, and handoffs, with people confirming the important decisions."

**Q3 · What did the manual pilot teach you that a dashboard couldn't?**
> "It showed me where the back-and-forth actually happened and which decisions people weren't comfortable delegating. I could see the missing information and the handoffs directly."

**Q4 · Why did you choose QR instead of improving onboarding or training?**
> "The extra dashboard was an interruption during a busy shift. Training might explain how to use it, but it wouldn't remove that interruption. The QR code put the entry point where staff were already working, while sensitive actions still required verification."

**Q5 · What was the hardest trade-off you made?**
> "How far to automate. A fully hands-off experience sounded attractive, but I didn't want a useful suggestion to become an automatic financial decision. We accepted some friction around sensitive actions so the model could help without unrestricted authority."

#### 二、工作流与实现 (Q6–Q11)

**Q6 · Can you walk me through one request from start to finish?**
> "A merchant entered the campaign requirements. Python checks validated the required information and constraints. The AI then suggested matches and a short script. The merchant reviewed the result, and the workflow moved into the next task stage. Payouts had their own rules and approval step; the model couldn't authorize them."

**Q7 · What exactly did the model do, and what stayed in code?**
> "The model handled creator suggestions and video-script drafts. Code handled the budget constraints, payout rules, and workflow checks. A model output was a proposal within that workflow—it still had to pass checks and human approval before execution."

**Q8 · What stack and model did you actually use?** \`[实现待补]\`
> "I built the rules and workflow logic in Python. The interface used \`[actual frontend]\`, the data lived in \`[actual database]\`, and I used \`[actual model and version]\` for matching and scripts. I chose that setup because \`[actual reason]\`."

**Q9 · What happened when the merchant left out important information?**
> "We blocked the incomplete request and asked for the missing information. I didn't want the model guessing a budget or another required field just to keep the conversation moving."

**Q10 · What if the model suggested a bad match or an inappropriate script?** \`[情境示范]\`
> "I'd separate the failure first. A rule violation should be caught by the relevant checks. A poor recommendation can pass those checks and still be unhelpful, so it needs quality review. Then I'd trace whether it came from input, output, or review criteria."

**Q11 · How would you handle a merchant changing a rule after approval?**
> "If it changes the amount or another material condition, the previous approval shouldn't silently carry over. In our payout workflow, changed parameters required approval again."

#### 三、权限与付款 (Q12–Q15)

**Q12 · How was scanning a QR code different from being authorized?**
> "The QR code opened the app; it wasn't proof that the person was the merchant. Sensitive features required the merchant's assigned admin code. That implementation relied on possession of the code, so I wouldn't claim it independently verified identity."

**Q13 · What happened if a payout request timed out?**
> "We didn't assume the payout had failed just because the response timed out. We checked the payment status before trying again, and retries used the same idempotency key for the same intended operation."

**Q14 · What does your idempotency key represent?**
> "One intended payment operation, rather than one button click. Retrying that operation should reuse its key. A different payment needs a different key, and changed payment parameters need fresh approval."

**Q15 · What if the amount changed after someone approved it?**
> "The earlier approval didn't automatically apply. The changed parameters had to go through approval again, so someone couldn't approve one amount and execute another."

#### 四、指标与业务结果 (Q16–Q19)

**Q16 · What exactly went from two weeks to under 48 hours?**
> "The time from a merchant posting the request to getting a creator matched and confirmed. It wasn't the time to publish the final content. The number was the average in our 22-store pilot."

**Q17 · How do you know AI caused that improvement?**
> "I wouldn't attribute the whole improvement to AI. We also reduced back-and-forth, changed the entry point, and clarified handoffs. I describe it as the result of the workflow redesign."

**Q18 · What do you mean by 85% of merchants coming back?** \`[指标待补]\`
> "I mean they started at least one more campaign, not simply that they logged in again. Over \`[actual observation window]\`, \`[number returning]\` out of \`[eligible merchants]\` did that. I'd call it repeat campaign activity, not revenue retention."

**Q19 · Does a pilot with 22 stores prove the product can scale?**
> "No. It gave us useful evidence about that workflow and those customers. It didn't prove the same adoption, economics, or support effort would hold at a much larger scale."

#### 五、评估与上线后运行 (Q20–Q26)

**Q20 · What did the 200 conversations actually test?**
> "They gave us real merchant and creator situations for evaluating matches and scripts—covering ordinary requests, ambiguous inputs, budget issues, and messy data. Hard-rule checks and usefulness were evaluated separately."

**Q21 · How did you keep yourself from overfitting to those examples?** \`[实现待补]\`
> "We separated the cases used for development from a holdout set. The actual split was \`[development count]\` and \`[holdout count]\`. The holdout wasn't used for routine prompt edits."

**Q22 · What would block a release?**
> "A hard-constraint violation in the designated evaluation set would block it. Zero observed hard-rule failures was a test result and a release condition—not a promise that production could never fail."

**Q23 · Why did you use five percent shadow traffic?**
> "Five percent was the sample we used, not a magic safety threshold. The new version ran in the background while users still saw the stable version, and the shadow path couldn't execute real writes."

**Q24 · What could a rollback actually undo?**
> "It could restore an earlier configuration or model setup for subsequent requests. It couldn't take back an action that had already happened—which is why execution controls mattered before payouts."

**Q25 · What if the model provider goes down during a campaign?** \`[情境示范]\`
> "I'd stop the workflow from waiting indefinitely, make the failure visible, and use a tested fallback or hand the task to a person. I wouldn't silently switch a sensitive workflow to an untested model."

**Q26 · A merchant says the app is too slow. What do you check?** \`[情境示范]\`
> "I'd clarify where they're waiting, time each stage—loading, input checks, model call, response—and separate first visible response from full completion before optimizing the bottleneck."

#### 六、交接与规模化 (Q27–Q30)

**Q27 · What changed when you expanded from cafés to beauty salons?**
> "Campaign requirements and fulfillment patterns differed, but shared orchestration, approval states, and payment checks could be reused via configuration. The new configuration still needed validation and its own evaluation cases."

**Q28 · What did a real handoff include?**
> "A named owner and a short operating guide: what the workflow could do, what still needed approval, what to check, and how to get help when something failed."

**Q29 · What would break first if you went from 22 stores to 200?** \`[情境示范]\`
> "I wouldn't assume the model would break first. I'd examine manual approvals, support load, configuration changes, and payment exceptions alongside technical capacity, and measure which constraint grows fastest."

**Q30 · What would you do differently if you started again?**
> "I'd bring a merchant into the workflow earlier, before investing two weeks in a full portal, and validate the handoffs and staff effort before building."`,
            },
            {
              id: 'fde30-mod0-s2',
              title: 'S2 · 部署最大难点：现场采用阻力与激励错位（Card B：Bomie QR 转折） ★',
              summary: '覆盖：部署最大难点、为什么做好了却没人用、现场观察与同理心',
              md: `## S2 · 部署最大难点：现场采用阻力与激励错位（Card B：Bomie QR 转折）

**How Interviewers Ask This**:
- *"What are the biggest difficulties in an FDE deployment? Tell me about a time a working tool wasn't getting used."*
- *"Why do most enterprise AI deployments stall after the demo?"*

> **📌 中文答题锚点**：① 核心结论：难点不在模型，而在无汇报权下让一线改变习惯 + 怕出事背锅；② **Bomie 咖啡馆现场**：门户技术正常但两周没人登录 → 站柜台观察发现店员同时盯三块屏幕（POS/外卖/IG），且店长怕 AI 写错 FTC 规则担责；③ 破局：砍掉额外登录改收银台 QR + 一键审批。

**🎙️ Full Spoken English Answer (~65–75s)**:
> "Honestly, the hardest part is rarely the AI model. It's getting real people to change how they work when you're not their boss.
>
> Leadership wants efficiency, frontline teams worry the tool adds chores or monitors them, and nobody knows who takes the blame if the AI messes up.
>
> We hit that wall at **Bomie**. Early on, I built this clean AI portal for local cafés. Technically it worked great. Two weeks later? Crickets. Nobody was logging in. So I literally stood behind the counter and watched them work. Baristas already had three tablets screaming at them—POS, Uber Eats, Instagram. They weren't opening a fourth screen. Plus, managers were scared an AI script would break FTC rules and land on them.
>
> So we flipped it. We ditched the extra login, moved the entry point to a register QR that saved them clicks, and put hard Python checks plus a one-tap owner approval in front of it. Once the tool made their day easier and kept them safe, they actually wanted to use it."

**⚡ Likely Follow-ups**:
- **How did you get the frontline team to trust you in the first place?**
  > "I skip the slide deck. I sit next to them for 30 minutes and ask, 'What part of your day do you hate most?' Then I fix one annoying chore first, and make it clear the tool is there to save them time—not to grade them."
- **Why QR instead of training or email reminders?**
  > "Reminders don't fix workflow friction during a lunch rush. Putting a QR right next to the register met them where they already stood."

---

### 📚 S2 延伸追问 30 题 + 高频实战 3 题（先练：\`1, 3, 5, 6, 11, 15, 16, 18, 21, 30\`）

> **与 S1 的分工**：S1 讲整段交付如何成功；S2 深挖你怎样发现用户障碍、为何改入口，以及如何判断采用改善。每题先直接回答问题，再补 1 句边界/理由。

#### 一、发现采用问题 (Q1–Q5)

**Q1 · What was the first sign that adoption was a problem?**
> "Two weeks after the portal was available, people still weren't logging in. The product could run, but it hadn't become part of their routine. That was the signal that I needed to look beyond the interface and see what happened during an actual shift."
*追问准备：准备你当时依据的实际观察或使用记录；不把“没人登录”自动解释成所有商户、所有时间都为零。*

**Q2 · What did you personally do to investigate?**
> "I went into the cafés and watched how staff worked behind the counter. Then I changed the entry point myself. I had built the portal, so I also had to own the fact that the experience I thought was convenient wasn't fitting into their day."
*追问准备：回答本人行动与责任，不必重新讲完整系统架构。*

**Q3 · What did you notice by watching them work?**
> "They already had several systems competing for attention. Opening another dashboard meant stepping out of the workflow they were already in. It helped me see the access step as part of the product experience, rather than treating it as something users should simply get used to."
*追问准备：补一个你真实看到的操作顺序或中断；不要为了画面感新增员工原话。*

**Q4 · How did you know it wasn't a technical bug?**
> "Technical functionality and adoption were separate questions. The portal worked, but that didn't explain why people weren't choosing to use it. Watching them work exposed a workflow problem that a successful demo hadn't shown. I wouldn't use that observation to claim there were no bugs anywhere."
*追问准备：准备你实际验证过的正常路径；日志、错误率若未确认不自动补成做过。*

**Q5 · Could the real issue have been that they didn't need the product?**
> "Yes, that was a possibility. Low usage alone doesn't tell you whether the problem is access, trust, or lack of value. The observation gave me a reason to test a lower-friction entry point. I'd still look for meaningful task completion and repeat use before concluding that demand was there."
*追问准备：首句承认替代解释，再解释怎样区分；不要把所有不使用都归为用户抗拒变化。*

#### 二、QR 选择与工作流调整 (Q6–Q10)

**Q6 · Why QR instead of better onboarding or training?**
> "Training could explain how to use the portal, but it wouldn't remove the extra interruption during a busy shift. The QR code made the workflow easier to reach at the register. We reduced the entry friction while keeping verification around sensitive features."
*追问准备：邮件提醒与集中培训是被放弃的方案。*

**Q7 · Why not just send them a link?**
> "The useful part was putting the entry point where the work happened. A link could also work if it was equally accessible; QR wasn't valuable just because it was QR. In that setting, it gave staff a visible way to reach the workflow without opening another dashboard first."
*追问准备：这是对方案选择的解释，不宣称做过 QR 与短信链接的对照实验。*

**Q8 · What other options did you consider?**
> "Email reminders and group training were alternatives. But those would still ask people to remember and return to the same separate portal. I chose to address the interruption itself. If the real problem had been confusion inside the workflow, I'd have needed a different fix."
*追问准备：准备实际权衡的时间、维护和使用条件；不添加未发生的试验结果。*

**Q9 · Was this a UI change or a backend change?**
> "The visible change was the entry point. The backend still needed merchant context, input checks, and controls around sensitive actions. I wouldn't describe it as removing all authentication. We removed the extra dashboard login step while keeping verification where the action required it."
*追问准备：具体改过哪些路由、会话和权限代码，按实际实现补充；不自动增加框架名。*

**Q10 · How did you stop the QR shortcut from becoming another confusing interface?** \`[情境示范]\`
> "I'd keep the first action tied to the task the merchant came to do. Removing a login is only useful if the next screen is clear. I'd watch whether people can start and finish the intended task, rather than assume that fewer clicks automatically means a better workflow."
*追问准备：这是设计与验证思路，不额外宣称已做过可用性实验。*

#### 三、信任与客户协作 (Q11–Q15)

**Q11 · What were the managers actually worried about?**
> "One concern was responsibility for AI-generated content, particularly missing disclosures. Making the app easier to open wouldn't resolve that. We also added checks and owner review, so there was a clearer point where someone could review the content before the next action."
*追问准备：不要把“更有控制感”说成已经保证法律合规。*

**Q12 · Were staff afraid that AI would replace them?**
> "I wouldn't assume that from low usage. The specific issues in this story were the extra workflow burden and concern about responsibility. I'd ask about those directly rather than label the team resistant to AI. Different people can avoid the same tool for different reasons."
*追问准备：监控、替代是一般性背景，不等于每位 BOMIE 员工都表达过这些担忧。*

**Q13 · Why didn't you just ask the owner to require everyone to use it?**
> "The owner could ask for usage, but that wouldn't fix the extra work we were creating. I wanted the workflow to be useful during a real shift, not just something staff opened because they were told to. So I addressed the friction and the review concerns first."
*追问准备：是你的判断，不新增一次老板已强制使用却失败的情节。*

**Q14 · How did you involve staff without turning this into endless consultation?**
> "I used observation to understand the problem, then made a focused change to the entry point. I didn't need everyone to design the whole product. I needed enough detail to understand the interruption and whether the revised workflow fitted better into their day."
*追问准备：被要求具体反馈时讲真实的一条，避免补造用户直接引语。*

**Q15 · Didn't human approval undermine the efficiency you were trying to create?**
> "It added friction, and that was a trade-off. But a payout or sensitive decision didn't need the same level of automation as drafting a script. I wanted fewer unnecessary steps in the everyday workflow while keeping deliberate checks around consequential actions."
*追问准备：准备审批等待时间的实际数据；没有数据时不声称审批没有降低效率。*

#### 四、采用指标与结果归因 (Q16–Q20)

**Q16 · What would you measure to know whether adoption improved?** \`[衡量思路]\`
> "I'd look beyond logins: whether eligible staff started a real task, completed it, and used the workflow again in a later period. I'd also look at how much help they needed. More scans wouldn't mean much if people still abandoned the task."
*追问准备：现场发起率、完成率、跨周复用率为衡量思路，不等于已记录全部埋点。*

**Q17 · What were the actual before-and-after adoption numbers?** \`[指标待补]\`
> "Before the change, \`[actual measure]\` was \`[baseline]\` over \`[period]\`. After the change, it was \`[result]\` using the same definition. I'd keep task initiation separate from completion and repeat use, because each tells us something different about whether the workflow was working."
*追问准备：填实际记录后再练。14 天到 48 小时是匹配确认周期，85% 是再次发起活动，都不能直接写成 QR 采用率。*

**Q18 · How do you know QR caused the improvement?**
> "I wouldn't attribute everything to QR. We also changed review controls and clarified parts of the workflow. I'd describe the result as a workflow improvement unless we had evidence isolating each change. QR addressed a specific access problem; it didn't prove every other issue was solved."
*追问准备：不自动新增随机实验；若有分阶段记录接真实证据。*

**Q19 · What if the owner loved it but staff still didn't use it?** \`[情境示范]\`
> "I'd separate the buyer's view from the user's experience. The owner might value the outcome while staff still carry extra work. I'd look at who starts the task, who has to finish it, and where the burden falls before deciding what to change."
*追问准备：这是处理思路，不宣称又发生过一场具体冲突。*

**Q20 · What if usage went up but the business result didn't?** \`[情境示范]\`
> "Then I wouldn't call the change a complete success. Higher usage could show that access was easier, but we'd still need useful campaigns and outcomes the merchant cared about. I'd trace where that connection was breaking instead of celebrating the adoption number on its own."
*追问准备：明确活动量、交付完成、收入的区别；没有收入证据不补造收入提升。*

#### 五、现场技术追问与失败处理 (Q21–Q25)

**Q21 · What if someone photographed the QR code?**
> "They could open the promotional page, but the QR code alone didn't authorize sensitive actions. Those required the merchant's assigned admin code. That implementation relied on possession of the code; it wasn't independent proof of the person's identity."
*追问准备：不要把商户 code 改写成已部署的个人账号、MFA 或不可转发凭证。*

**Q22 · How would you handle staff sharing a device?** \`[情境示范]\`
> "I'd check which actions the shared session allows and which need separate verification. Convenience at the counter shouldn't silently grant payment authority. I'd also be clear that a shared merchant code doesn't tell us which individual acted; that matters if individual accountability is required."
*追问准备：设备会话与超时退出未展开，不声称已具备员工级审计。*

**Q23 · What happens if the network or model is unavailable?** \`[情境示范]\`
> "I'd make the failure visible and avoid leaving staff waiting indefinitely. A model failure shouldn't turn into permission to skip checks or approve a payment. Then I'd use an appropriate tested fallback or human handoff, depending on which part of the task failed."
*追问准备：不新增离线能力、缓存或多模型容灾，按真实代码路径补齐。*

**Q24 · Could repeated scans or taps create duplicate tasks or payouts?**
> "Opening the entry page and executing a payment are different operations. For payouts, the workflow used approval and idempotency controls. I'd examine task creation separately rather than assume payment protection covered everything. Whether duplicate campaign creation was prevented needs its own implementation details."
*追问准备：材料确认付款幂等，未说明活动创建防重机制，不泛化。*

**Q25 · Did the Python checks guarantee that the content was compliant?**
> "No. They could catch specified missing fields or disclosure items, but that wasn't the same as making a complete legal judgment about the content. That's why I kept review in the workflow. A passed check meant it passed that check, not that every risk had disappeared."
*追问准备：只解释现有能力边界，不提供法律结论。*

#### 六、验证选择与复用经验 (Q26–Q30)

**Q26 · How would you investigate usage without exposing unnecessary customer data?** \`[情境示范]\`
> "I'd collect only what I needed to understand the workflow, such as whether a step started or completed. I'd separate that from reviewing actual content. If content review was necessary, I'd check the access and handling requirements rather than copy everything into analytics."
*追问准备：不新增已实现的埋点、脱敏或日志系统，按真实字段补充。*

**Q27 · How did you hand the revised workflow back to the merchant?**
> "I left a named owner a short operating guide covering the workflow, the approval points, and what to do when something needed attention. The purpose was to make day-to-day use understandable, rather than leave them with a new entry point and no idea who was responsible."
*追问准备：是否完成独立操作验收按真实过程补充。*

**Q28 · Would you use QR for every customer?** \`[方法说明]\`
> "No. I'd reuse the principle of putting the tool into the existing workflow. At a café register, QR was a practical entry point. Somewhere else, a link or an existing application might fit better. I'd look at the setting before copying the interface."
*追问准备：复用判断方法与复用技术方案是两回事，不声称已实现所有替代入口。*

**Q29 · What product insight did you take from this beyond one café?**
> "I started treating the path into the workflow as part of the product, not an onboarding detail. The matching and script generation could be useful, but people still had to reach them during a real shift. That influenced how I thought about deployment and the effort we were asking from users."
*追问准备：可接美容院差异，但不需把整段产品化故事重新讲完。*

**Q30 · What would you do differently next time?**
> "I'd watch the work earlier, before spending two weeks on a full portal. I'd test whether someone could reach and complete the useful part during a busy shift. That would help me separate a workflow problem from a model problem before investing in the wrong fix."
*追问准备：承认具体误判，不把责任归为用户落后。*

#### 七、补充高频实战 3 题（审美抵触 · POS 集成 · 移动端小屏取舍）

**Q31 · What if a boutique café refused to put a QR code on their counter for aesthetic reasons?** \`[情境示范]\`
> "For shops that hated counter clutter, we'd keep a small card tucked behind the register only staff see, or send a direct mobile link to the manager. The principle was lowering entry friction, not literally forcing a sticker on the counter."

**Q32 · Why didn't you integrate directly into their POS (like Square or Toast) instead of a QR code?**
> "POS approvals and integration work would have taken weeks before we even proved merchants wanted the workflow. A scoped QR entry let us validate the counter habit quickly without waiting on POS dependencies."

**Q33 · Didn't moving to a phone QR create a tiny-screen UX problem for reviewing creator scripts?**
> "Yes, editing long briefs on a phone is painful! That's why we kept the mobile flow focused on a short summary and quick approve/reject rather than squeezing a full desktop dashboard onto a phone screen."`,
            },
            {
              id: 'fde30-mod0-s3',
              title: 'S3 · 失败复盘：早期盲目做“全自动门户”的教训（Card C：Failure Story） ★',
              summary: '覆盖：失败部署经历、过早全自动误判、如何改变后续交付方法',
              md: `## S3 · 失败复盘：早期盲目做“全自动门户”的教训（Card C：Failure Story）

**How Interviewers Ask This**:
- *"Tell me about a time a deployment failed or didn't stick. What mistake did you make?"*
- *"Tell me about a time you misjudged a customer's readiness for AI."*

> **📌 中文答题锚点**：① **我的错误假设**：早期轻信商户“全自动引擎”愿望，没做人工陪跑直接闷头写了两周完整后台；② **后果**：一线员工觉得增加负担直接冷处理，且因缺内部 Owner 与前置审批门禁导致早期草稿漏披露检查、被迫返工；③ **彻底改法**：先跑 48 小时人工试点（70% 业务 + 30% AI），确认谁受益、锁死日常 Owner 再写重代码。

**🎙️ Full Spoken English Answer (~65–75s)**:
> "Yeah, I learned that lesson the hard way early on at **Bomie**. A merchant asked for a 'fully automated creator engine.' Instead of asking how their staff actually worked, I went straight into builder mode and spent two weeks shipping a full portal.
>
> It flopped right away. Staff ignored it because we hadn't answered the simplest question: 'Why should the people using this every day care?' Worse, without a clear internal owner or hard approval gates, early drafts missed basic disclosure checks and forced a painful rework. I had built software for a dream workflow that didn't exist.
>
> That failure changed how I work. Now, I avoid shipping a full build on Day 1. I start with a 48-hour manual pilot—70% business context, 30% AI—to see who actually wins, lock in a daily owner, and turn real mistakes into tests before we scale."

**⚡ Likely Follow-ups**:
- **How do you surface that kind of user resistance earlier?**
  > "Watch what they do, not what they nod to in kickoff meetings. In the first 48 hours, look at who actually tests the manual pilot—and if they sneak back to spreadsheets when nobody's looking."
- **Have you ever paused a deployment because the change conditions weren't there?**
  > "Yes. If I can't point to the exact person whose week gets easier in 4 to 6 weeks, I tell the sponsor upfront: let's pause the big build and test a small manual slice first."

---

### 📚 S3 失败复盘追问 30 题（先练：\`1, 2, 3, 7, 9, 10, 12, 18, 21, 26\`）

> **与 S2 的分工**：S2 讲怎样诊断采用障碍；S3 讲**你为什么做出原来的判断、承担什么责任、怎样改变决策过程**。早期披露问题统一以 **“早期草稿缺检查、返工”** 为口径，不扩大成已公开发布违规。

#### 一、误判与个人责任 (Q1–Q5)

**Q1 · What was the actual failure?**
> "I built a portal that worked technically but didn't fit how café staff worked. People weren't using it, and we had to rework the entry point and review controls. The failure was investing in a full workflow before validating how people would actually use it."
*追问准备：聚焦自己的决策，不把系统最终成功当成早期没有失败。*

**Q2 · What part of that was your responsibility?**
> "I was the founder and built the initial version myself. I accepted the request for a fully automated creator workflow without doing enough observation first. I owned that decision, so I also had to own the rework rather than explain the result as staff being unwilling to change."
*追问准备：可以讲用户反馈，但不把责任推给客户提错需求。*

**Q3 · Why did the original approach seem reasonable at the time?**
> "The request was clear at the feature level: make the creator process easier and more automated. I moved too quickly from that request to a product solution. Looking back, I had a description of what the merchant wanted, but not enough evidence about the day-to-day workflow."
*追问准备：解释当时推理，不补造老板压力或未经提供的动机。*

**Q4 · What assumption turned out to be wrong?**
> "I assumed a clean portal would make the work easier. That missed the effort of opening another system during a busy shift. The experience inside the portal could be polished and still ask too much from the person who had to start using it."
*追问准备：不要只说“没做好 discovery”，给出具体错误假设。*

**Q5 · Was this a product failure or an engineering failure?**
> "There were two separate issues. The entry point didn't fit the users' routine, and the early workflow needed stronger review controls. A successful technical demo didn't establish adoption, and working functionality didn't mean all the release conditions were ready."
*追问准备：早期草稿缺披露检查；不扩大成数据泄露、付款事故或法律处罚。*

#### 二、发现问题与实际代价 (Q6–Q10)

**Q6 · What was the earliest signal you should have paid more attention to?**
> "Low usage was the clear signal once the portal was available. What I should have done earlier was watch staff try the workflow during a normal shift. That would have tested my assumption before I invested two weeks in a fuller build."
*追问准备：不编造曾被忽略的员工警告或预先已有的埋点。*

**Q7 · How long did it take you to recognize the problem?**
> "The portal took about two weeks to build, and the story describes poor usage roughly two weeks after it became available. Those are different periods. I'd keep the timeline clear rather than combine build time and observation time into one number."
*追问准备：避免把“开发两周”和“上线后两周”混为一谈。*

**Q8 · How did you distinguish a temporary learning curve from a deeper problem?**
> "I went into the cafés and watched the work. Staff already had several systems competing for attention. That gave me a specific reason to question the entry point. I didn't want to assume that another reminder or more time would solve an interruption built into the workflow."
*追问准备：准备一个真实观察，说明你如何更新判断。*

**Q9 · What did the failure actually cost?**
> "The immediate cost was building for two weeks before properly validating the workflow, followed by rework. I wouldn't call every line of that work wasted, because parts of the product remained useful. But I committed effort before I had enough evidence about adoption."
*追问准备：没有确认金额、流失客户数或额外返工天数，不填入这些数字。*

**Q10 · Did the disclosure issue reach customers or get published?**
> "The issue I'm describing was in early drafts: they missed disclosure checks and needed rework. I'd keep that separate from a claim that noncompliant posts were published. To describe any external impact, I'd need to identify the actual content and what happened to it."
*追问准备：保持 early drafts 口径，不沿用“已发布帖子漏披露”的更强说法。*

#### 三、修正决策与客户恢复 (Q11–Q15)

**Q11 · What did you change first?**
> "I stepped back from adding features and returned to the workflow. I ran matches manually, observed staff at the counter, and narrowed what the first version needed to do. That led to the QR entry point and clearer checks and approval around sensitive actions."
*追问准备：与 S1“门户受挫后重置”时间线一致。*

**Q12 · Why go back to a manual pilot after building software?**
> "Because I needed to understand the work without hiding the uncertainty behind more software. Running it manually exposed the back-and-forth and the decisions people still needed to make. That helped me decide what to automate, what to validate, and what to leave for review."
*追问准备：讲人工试点降低了什么认知风险，不把人工流程包装成已规模化。*

**Q13 · What could you really learn in a 48-hour pilot?**
> "It could test a narrow question about the workflow: what information was missing, where a handoff stalled, or whether someone could use the first slice. It couldn't establish long-term retention or prove that the whole business model worked. I'd keep the claim proportional to the test."
*追问准备：48 小时是窄验证窗口，不声称 22 店与 48 达人全部验证都在 48 小时完成。*

**Q14 · How did you decide what to keep and what to rebuild?**
> "I focused on the assumption that had failed. The entry point needed to change, while the useful matching and workflow capabilities didn't all need to be thrown away. We also strengthened the rules and review points. A reset didn't have to mean replacing the entire system."
*追问准备：精确模块复用与代码修改范围以实际仓库为准。*

**Q15 · Why didn't you abandon the project?**
> "The evidence showed that our first delivery approach wasn't working. It didn't automatically show that merchants had no need for help with creators. A smaller manual workflow let me investigate that distinction before deciding whether to invest further."
*追问准备：说明继续投入的证据与范围，不只说“创始人坚持”。*

#### 四、技术修正与发布判断 (Q16–Q20)

**Q16 · What technical change helped prevent a repeat?**
> "We separated the model's suggestions from the rules and approvals that controlled execution. Budget and payout constraints lived in code, and sensitive actions required approval. That made the boundaries clearer, instead of depending on a model response to carry the whole workflow safely."
*追问准备：不把代码等同于绝对无风险。*

**Q17 · Why wasn't human approval enough by itself?**
> "A person still needs to know what they're approving. I'd distinguish the approval step from the input checks and the action being executed. In our payout workflow, changed parameters required approval again. A generic confirmation shouldn't silently cover a different action."
*追问准备：参数重批来自既有材料，额外实现不自动新增。*

**Q18 · How did you turn mistakes into tests?**
> "We used real merchant and creator interactions to build an evaluation baseline. Hard-rule failures and usefulness needed different checks. That gave us cases to revisit when changing prompts or rules, rather than relying on another successful demo to tell us the rework was finished."
*追问准备：不把全部 200 条都说成事故样本。*

**Q19 · What would have blocked the revised version from launching?**
> "A hard-constraint violation in the designated evaluation set would block release. I'd also consider whether the output was useful and whether the intended person could actually complete the workflow. Passing a rules test alone wouldn't establish that the product was ready for everyday use."
*追问准备：已给定零违反发布门槛；质量与采用验收按实际补充。*

**Q20 · If the same failure appeared again, how would you investigate it?** \`[情境示范]\`
> "I'd first identify whether it was the same cause. Low usage could come from access, lack of value, or trust. A bad output could come from missing information, the model, or a rule. I'd locate the failure before applying the previous fix again."
*追问准备：不把一种成功修正变成所有部署问题的固定解法。*

#### 五、效果证据与取舍 (Q21–Q25)

**Q21 · How did you know the correction worked?**
> "The revised workflow made it easier to reach the task and added clearer controls. The broader pilot also reduced matching-and-confirmation time from about two weeks to under 48 hours. I'd discuss adoption separately, using actual task completion and repeat-use records rather than treating speed as proof of usage."
*追问准备：S2 指标与 S1 匹配周期不能混用。*

**Q22 · Can you show a concrete before-and-after adoption result?** \`[指标待补]\`
> "Before the change, \`[actual adoption measure]\` was \`[baseline]\` over \`[period]\`. Afterward, it was \`[result]\` using the same definition. That evidence would show whether the access change helped people use the workflow, separately from how quickly a creator was matched."
*追问准备：没有记录就用可核对的定性观察，不生成百分比。*

**Q23 · How much of the recovery came from AI?**
> "I wouldn't assign the entire recovery to AI. We changed the entry point, clarified the workflow, and added controls, alongside the matching and script capabilities. I'd describe the improvement at the workflow level unless there was evidence separating each contribution."
*追问准备：承认组合改进归因边界，不自动声称随机实验。*

**Q24 · What did you give up by making the workflow less automated?**
> "We accepted review effort around sensitive decisions. That reduced the promise of a completely hands-off experience, but it also made the authority boundaries clearer. I wanted automation where it helped, without letting the desire for speed remove necessary checks."
*追问准备：不声称有审批就必然更快。*

**Q25 · Did the manual pilot create something that couldn't scale?**
> "The manual pilot was a way to learn, not the final operating model. It helped identify the repeatable parts that became software and the decisions that still needed review. I'd evaluate the ongoing manual workload separately before claiming that the result scaled economically."
*追问准备：不把短期陪跑投入隐藏在自助率指标里。*

#### 六、反思与高压追问 (Q26–Q30)

**Q26 · What would you do differently next time?**
> "I'd observe the workflow and test a narrow slice before committing to a full portal. I'd also identify who uses it and who reviews sensitive actions earlier. The main change is the order of validation, rather than simply promising to build faster next time."
*追问准备：回答流程怎样改变，避免空泛的“多沟通”。*

**Q27 · How can you show that you actually learned from it?**
> "The change was visible in how I worked afterward: a smaller manual test, clearer scope, explicit controls, and evaluation cases before expanding. Those are more concrete than saying I became customer-focused. To make the lesson stronger, I'd show the actual artifacts or a later decision shaped by them."
*追问准备：可出示真实范围文档或测试；未提供第二次事件不编造。*

**Q28 · How would you explain the mistake to the customer?** \`[沟通示范]\`
> "I moved too quickly into building the portal before understanding how your team would use it. That created extra work, and I own that. I'd like to reset around one useful workflow, test it with your team, and agree on what we need to see before expanding."
*追问准备：这是可用表达范例，不宣称当时逐字说过。*

**Q29 · What if a customer still insists on full automation?** \`[情境示范]\`
> "I'd clarify the outcome they want and make the trade-off explicit. We could automate the lower-risk parts first while keeping review around sensitive execution. If they wanted to remove those controls, I'd explain what evidence and safeguards were still missing rather than promise the same reliability."
*追问准备：不新增承诺日期或法律结论。*

**Q30 · What is the one lesson you would want us to remember?**
> "I learned to test the workflow before investing in the interface. I could build a product that worked and still miss what made it usable during a real shift. Taking responsibility meant changing how I validated the next version, not just polishing the one that failed."
*追问准备：用作收束，具体追问仍回到事实。*`,
            },
            {
              id: 'fde30-mod0-s4',
              title: 'S4 · 跨组冲突：无实权推动多部门对齐与反抵触（Card D：TikTok Shop） ★',
              summary: '专注一次跨组冲突：TikTok 监管波动期无实权对齐 Product/Eng/Legal/Ops（数据孤岛放追问）',
              md: `## S4 · 跨组冲突：无实权推动多部门对齐与反抵触（Card D：TikTok Shop）

**How Interviewers Ask This**:
- *"Tell me about a time you drove alignment across skeptical teams without formal authority."*
- *"How do you handle cross-functional turf wars when teams push back on a new workflow?"*

> **📌 中文答题锚点**：（专注一场真实跨组冲突，不硬塞大迁移与筛选杂项！）① **背景**：TikTok Shop 监管波动期，Product、Engineering、Legal 和 Ops 诉求打架，没人想再接一套僵化流程；② **动作（Turn Skeptic into Rule Owner）**：不直接压流程，先找最挑刺的一线 Ops 团队收集「例外清单」，让他们共同制定升级规则与验收标准；③ **结果**：消除部门抵触，准时稳定上线且无运营中断，支撑整体创作者留存保持在 90%+。

**🎙️ Full Spoken English Answer (~60–70s)**:
> "If a CEO struggles to force change internally, an outsider without direct authority is going to struggle even more. So when teams protect their turf, I don't push a grand reorg from the top.
>
> Instead, **I turn the biggest skeptic into the rule owner**. At **TikTok Shop**, I had to align Product, Engineering, Legal, and Ops during heavy regulatory uncertainty. Nobody wanted another rigid process slowing them down. Rather than forcing a generic checklist on Ops, I sat with the most vocal team leads, collected their 'exception list'—the messy cases they actually worried about—and let them co-own the escalation rules and sign-off bar.
>
> Because their judgment shaped the rules, resistance turned into ownership. We shipped on time without operational disruptions, helping keep creator retention steady above 90% through that transition."

**⚡ Likely Follow-ups**:
- **How do you deploy if client data is also stuck in messy legacy silos? (Data Silos)**
  > "Avoid blocking first value on a six-month data migration. Wrap a thin read layer over existing tables for one high-value slice—like we did on TikTok's Shopify pipeline—quarantine broken rows, and prove ROI first."
- **What if the customer insists on a big-bang rollout anyway?**
  > "I frame it as protecting them: 'Let's keep the big vision, and just prove it on one team in 4 weeks first so we don't scale the wrong guess to 500 people.'"

---

### 📚 S4 TikTok 跨组冲突追问 30 题（先练：\`1, 2, 3, 6, 7, 9, 11, 13, 24, 27\`）

> **核心提醒**：\`S4\` 开练前必须先把 **\`Q1 项目名\`、\`Q2 两方真实分歧\`、\`Q7 一条真实例外\`** 填实！表达主线：**哪项分歧 → 我做了什么 → 什么决定改变了 → 结果如何**。

#### 一、具体冲突与职责 (Q1–Q5)

**Q1 · What exactly was the project?** \`[事实待补]\`
> "It was \`[actual project or workflow]\` during a period of regulatory uncertainty at TikTok Shop. My responsibility was \`[actual scope]\`. The cross-functional issue was agreeing how exceptions should be handled across Product, Engineering, Legal, and Ops without creating an unworkable process."
*追问准备：用真实项目替换（可脱敏），不要用监管背景代替项目介绍。*

**Q2 · What was the actual disagreement?** \`[事实待补]\`
> "\`[Team or role A]\` wanted \`[specific approach]\` because \`[actual concern]\`. \`[Team or role B]\` was concerned about \`[specific consequence]\`. My job was to turn that disagreement into a decision about \`[actual rule or workflow]\`, rather than ask everyone to support a vague process."
*追问准备：至少填一个真实两方分歧，不凭刻板印象编造。*

**Q3 · What was your personal contribution?**
> "I worked across the teams, collected the exception cases from Ops, and helped turn those concerns into shared escalation rules and acceptance criteria. I wasn't managing all of those teams. My contribution was making the disagreement specific enough that people could work toward a decision."
*追问准备：最终技术实现与正式审批属于谁按实际职责说明。*

**Q4 · Why were the Ops leads resistant?**
> "They didn't want a generic process that ignored the cases they had to deal with. I focused on those exceptions rather than treating the resistance as a personality problem. Their operational knowledge was useful input to the design, not simply something I needed to overcome."
*追问准备：用实际诉求解释，不假定对方争地盘或故意拖延。*

**Q5 · Why couldn't you just tell them what to do?**
> "I didn't have direct authority over the teams involved. But even with authority, an instruction wouldn't resolve whether the workflow handled their real exceptions. I needed their knowledge and participation, so I focused on making the decision and its consequences clear."
*追问准备：说明影响力来源，不把无汇报权说成完全无责任。*

#### 二、收集例外与共同制定规则 (Q6–Q10)

**Q6 · What did you do first to get them engaged?**
> "I asked the Ops leads about the cases they were most concerned the process would miss. That shifted the discussion away from a generic checklist. We had something concrete to review, and their judgment could shape the escalation rules instead of only appearing as an objection at the end."
*追问准备：准备一个真实例外，不编造逐字对话。*

**Q7 · Give me one example from that exception list.** \`[事实待补]\`
> "One example was \`[actual exception]\`. The normal path assumed \`[assumption]\`, but in that case \`[what was different]\`. Ops was concerned about \`[actual consequence]\`. We changed \`[specific rule or escalation]\` so the case had a clear next step and owner."
*追问准备：S4 最关键补充字段；脱敏后讲逻辑，不披露敏感细节。*

**Q8 · How did you turn an exception into something actionable?** \`[方法说明]\`
> "I'd make the trigger, required information, next action, and responsible role explicit. Then the teams can review the same case instead of debating broad principles. For this story, I'd demonstrate that using one of the actual escalation rules we agreed on."
*追问准备：接真实规则时改为具体过去时，不自动宣称当时有自动化规则引擎。*

**Q9 · What did co-owning the rules actually mean?**
> "Ops helped define the cases and the escalation standard, rather than receiving a finished checklist. That didn't mean one skeptical person could override every other function. The point was to include operational judgment while keeping the relevant review and approval responsibilities clear."
*追问准备：准备真实的验收和最终签字职责。*

**Q10 · Why did involving them change the conversation?**
> "Their concerns became part of the requirements we were discussing. They could see where an exception was handled and where it still needed a decision. That made cooperation more concrete than asking them to trust a generic promise that the new process would work."
*追问准备：准备态度改变后的具体参与行为（如参与测试/确认规则）。*

#### 三、分歧未解决时的推进 (Q11–Q15)

**Q11 · What if they still disagreed after you involved them?** \`[情境示范]\`
> "I'd identify what was still unresolved: a factual assumption, an operational cost, or a risk decision. Those need different responses. We could test an assumption or compare the workload; a risk decision needs the appropriate owner. More meetings wouldn't help unless we knew which decision was missing."
*追问准备：不宣称某次分歧已通过实验解决，除非有真实案例。*

**Q12 · What if Ops and Legal wanted incompatible approaches?** \`[情境示范]\`
> "I'd clarify which constraint was mandatory and where we still had design choices. Then I'd bring the impact of each option to the responsible owners. I wouldn't ask either team to casually waive a requirement, or promise that a technical workaround removed a decision they still needed to make."
*追问准备：回到实际约束与权责，不新增具体法律结论。*

**Q13 · When would you escalate to a senior sponsor?** \`[情境示范]\`
> "When the remaining choice exceeded the team's authority or required a trade-off the owners couldn't resolve. I'd bring the options, impact, and decision needed. Escalation should help the sponsor choose; it shouldn't just report that another team is being difficult."
*追问准备：准备实际 sponsor 职责，不自动写成自己有最终拍板权。*

**Q14 · What would make you recommend pausing the rollout?** \`[情境示范]\`
> "If a material risk had no agreed handling path, or nobody could take responsibility for a required decision, I'd raise that before launch. I'd compare a pause with a smaller validated scope. Hitting the date alone wouldn't justify leaving a known critical gap unresolved."
*追问准备：不混入其他项目的暂停事件。*

**Q15 · How do you avoid giving the loudest skeptic too much power?** \`[方法说明]\`
> "I'd involve them for the knowledge they bring, not because being the loudest should decide the outcome. Their cases need to be considered alongside other users, requirements, and constraints. Co-owning the standard means contributing to a defensible decision, not receiving an unlimited veto."
*追问准备：“turn the skeptic into the rule owner”是沟通概括，不代表权限随意转移。*

#### 四、要求转译与技术协作 (Q16–Q20)

**Q16 · What did Engineering actually receive from you?** \`[事实待补]\`
> "For \`[actual case]\`, I translated the concern into \`[actual requirement or artifact]\`, including the conditions and expected handling. Engineering owned \`[actual implementation scope]\`, while I owned \`[actual requirement or coordination scope]\`. That made it clearer what needed to be built and how we would review it."
*追问准备：填真实文档、工单或规则说明，不声称亲自实现 TikTok 后端。*

**Q17 · How would you define acceptance criteria for an escalation rule?** \`[情境示范]\`
> "I'd start with representative cases: what should stay in the normal path, what should escalate, and what information the receiving team needs. I'd also check ambiguous and missing-data cases. The standard should describe observable behavior rather than simply say the workflow must be safe and efficient."
*追问准备：不把 BOMIE 200 条评估集搬到 TikTok。*

**Q18 · What if the team wouldn't provide data access?** \`[情境示范]\`
> "I'd clarify what information was actually needed and why access was restricted. A permitted sample or a walkthrough might answer an early question, but it wouldn't replace production access if the final workflow required it. I'd document that dependency rather than bypass the restriction."
*追问准备：不假定阻碍是政治行为，不把薄接口当绕过权限方式。*

**Q19 · How would you handle changing requirements during the project?** \`[情境示范]\`
> "I'd make the change and its impact explicit: which rules, tests, responsibilities, or delivery dates it affects. Then I'd get the relevant owners to decide what changes with it. A new requirement shouldn't quietly invalidate the basis on which the previous version was approved."
*追问准备：不新增未经确认的版本库或审批工具主张。*

**Q20 · What if the customer needed an exception Engineering couldn't support yet?** \`[情境示范]\`
> "I'd separate the immediate need from a platform commitment. We could examine a smaller supported scope or a controlled manual path, if appropriate. I'd be clear about the limits and ongoing cost rather than promise a one-off workaround that nobody could maintain."
*追问准备：用真实处理方式替换通用思路。*

#### 五、结果与证据 (Q21–Q25)

**Q21 · What did shipped on time mean in this case?** \`[事实待补]\`
> "The committed milestone was \`[actual milestone]\` by \`[actual date or period]\`, and we delivered \`[actual scope]\`. I'd distinguish that from delivering every possible feature. The meaningful point is whether we met the agreed commitment with the required operational handling in place."
*追问准备：明确具体里程碑和日期，不把范围调整隐藏在准时中。*

**Q22 · What do you mean by no operational disruptions?** \`[指标待补]\`
> "I'd define that against the workflow we were responsible for: \`[actual operational measure]\` over \`[observation period]\`. I wouldn't use the phrase to imply there were no incidents anywhere at TikTok. The claim needs a clear scope and evidence."
*追问准备：没有范围与记录时可先省略“零中断”绝对表述。*

**Q23 · How was the more-than-90-percent creator retention measured?** \`[指标待补]\`
> "It referred to \`[actual creator cohort]\` over \`[actual retention window]\`, with \`[actual retained definition]\`. That was a broader operating result during the period. I'd give the denominator and time window before using it to support a claim about the project."
*追问准备：不混用不同地区/周期留存口径，不自动填 30 天或 90 天。*

**Q24 · How much of that retention result was caused by your work?**
> "I wouldn't attribute the entire retention result to this project or to me. Multiple teams and external factors were involved. My contribution was helping align the escalation rules and delivery. I'd present retention as context unless there was evidence isolating the effect of that work."
*追问准备：保留成果背景，明确个人贡献和因果边界。*

**Q25 · How do you know resistance actually turned into ownership?** \`[证据待补]\`
> "I'd point to observable behavior: \`[actual participation or decision]\`, followed by \`[actual outcome]\`. Agreement in a meeting isn't enough. The stronger evidence is whether the people involved helped apply, validate, or maintain the standard afterward."
*追问准备：填测试、维护或主动采用的具体例子。*

#### 六、个人判断与迁移 (Q26–Q30)

**Q26 · What would have been different without you?**
> "I'd be careful not to claim the project could only succeed because of me. My specific contribution was bringing the operational exceptions into the shared discussion and helping coordinate decisions across functions. I'd explain which decision I changed, using the actual example, rather than take credit for everyone's work."
*追问准备：准备一项你推动改变的实际决定。*

**Q27 · What did you learn about leading without authority?**
> "I learned that cooperation gets easier when the decision is concrete and people can see how their expertise affects it. I couldn't simply ask everyone to align. I needed to understand the exceptions, make the trade-offs visible, and follow through on the decisions we reached."
*追问准备：不把“没有权力”当作降低执行责任的理由。*

**Q28 · How would you use this approach as an FDPM with an enterprise customer?** \`[迁移示范]\`
> "I'd identify the sponsor, the people doing the work, and the owners of the relevant constraints. Then I'd start with actual cases they're worried about. The goal would be a shared definition of acceptable behavior, with a clear decision path, before making promises about the rollout."
*追问准备：不宣称 TikTok 内部协作与外部部署完全相同。*

**Q29 · What could you have done better?** \`[事实待补]\`
> "I could have \`[actual improvement]\`, because \`[specific consequence in the project]\`. The change I would make is \`[concrete next action]\`. I'd choose a real shortcoming here rather than turn it into a disguised strength or invent a failure to complete the story."
*追问准备：补一个 S4 真实反思，不挪用 BOMIE 门户失败。*

**Q30 · What is your main takeaway from this conflict?**
> "I don't see the skeptic as someone I need to defeat. Often they know where the process is most likely to fail. My job is to turn that knowledge into clear requirements and decisions, while keeping ownership and accountability explicit."
*追问准备：收束简洁即可，追问回到具体人、例外和决定。*`,
            },
            {
              id: 'fde30-mod0-s5',
              title: 'S5 · 自动化边界、法务合规与安全防线（Card E：Safety & Legal） ★',
              summary: '覆盖：AI 自动化边界、Legal/InfoSec 卡脖子、PII/权限/人工审批/影子回放',
              md: `## S5 · 自动化边界、法务合规与安全防线（Card E：Safety & Legal）

**How Interviewers Ask This**:
- *"Where do you draw the line between what the AI automates vs. what stays deterministic or human-approved?"*
- *"Tell me about a time Legal or InfoSec pushed back on an AI rollout. How did you get them comfortable?"*

> **📌 中文答题锚点**：① **金句破题**：*"再像样的模型回答，也不能直接把钱转走"*（*A convincing model response shouldn't be enough to move someone's money.*）；② **不拿 Prompt 哄法务**：PII 前置脱敏 + 库层 \`tenant_id\`/RBAC 权限隔离 + 高危写操作前置人工确认门（Bomie 托管/披露门禁 + TikTok SAIO 升级路径）；③ **Shadow Replay 审计证据** + 保留模型 Optionality。

**🎙️ Full Spoken English Answer (~65–75s)**:
> "Legal and Security should be tough! And honestly, they rarely trust 'we told the prompt not to leak data'—nor should they. My rule is simple: **a convincing model response shouldn't be enough to move someone's money**.
>
> So when compliance pushes back, I move enforceable constraints—like budgets, permissions, and approvals—out of the prompt and into code. First, we scrub PII before it hits the model and enforce user permissions at the database layer so nobody can pull records they shouldn't. Second, I separate content checks from actual execution: disclosure checks flag missing items for review, while real payouts—like **Bomie's** milestone escrow—wait for human approval before money moves. Third, we run a **shadow replay** on past tickets so Legal sees concrete pass/fail numbers and audit logs before live users touch it.
>
> I also keep our eval suite separate from any one model vendor, so comparing or switching models is much easier. Once Legal sees real controls and audit logs instead of hand-waving, it clears the core risk questions so we can ship."

**⚡ Likely Follow-ups**:
- **What if Legal wants zero AI on a specific step?**
  > "I'm usually quick to agree there! If a simple Python rule or template gives 100% predictability—like payouts or legal disclaimers—putting an AI there is all risk and zero upside."
- **Can Python checks alone guarantee FTC compliance?**
  > "No—code checks required tags and blocks missing fields, while placement and wording nuance still rely on templates and human review."

---

### 📚 S5 自动化边界与风险控制追问 30 题（先练：\`1, 3, 6, 7, 11, 12, 14, 21, 23, 29\`）

> **与 S6 的分工**：S5 关注**谁有权看什么、批准什么、执行什么，以及控制能覆盖的范围**；S6 关注输出好不好、变更怎么验证与运行问题怎样发现。每题用 **“具体控制 → 作用范围 → 剩余风险”** 展开。

#### 一、风险判断与自动化范围 (Q1–Q5)

**Q1 · What risk were you actually trying to control?**
> "The model could make a useful suggestion without being entitled to execute it. At Bomie, that distinction mattered for budgets and payouts. I wanted matching and script generation to help the workflow, while the rules and approvals determined whether a consequential action could go ahead."
*追问准备：用实际资金流程作例子，不把所有风险都归为幻觉。*

**Q2 · How did you decide which actions needed human approval?**
> "I looked at the consequence of a wrong action and how easily it could be corrected. Drafting a script and moving money were different decisions. We kept review around sensitive actions rather than treating every step as either fully automatic or fully manual."
*追问准备：准备真实审批清单；可逆性只是一个因素，不能说所有可逆动作都可自动执行。*

**Q3 · Why not let the AI decide whether an action is safe?**
> "Because that would make the same uncertain component both propose the action and authorize it. We used code for enforceable constraints and people for the review decisions that needed them. A convincing explanation from the model didn't give it extra authority over a payout."
*追问准备：解释职责分离，不声称程序没有缺陷或人不会误判。*

**Q4 · Does moving rules into code make the system safe?**
> "It makes specific constraints enforceable, but it doesn't make the whole system risk-free. The rule can still be wrong, the input can be incomplete, or the implementation can fail. I'd explain which checks existed, how they were tested, and what still required review."
*追问准备：准备一条实际规则与失败测试，不用“hard code”结束回答。*

**Q5 · What efficiency did you give up for those controls?**
> "Sensitive actions still took review effort. That was a deliberate trade-off: reduce unnecessary work in matching and content preparation, while keeping control over consequential execution. I wouldn't claim approval was free; I'd look at the waiting time and workload it added."
*追问准备：实际等待时间和成本未提供，不补数字。*

#### 二、身份与商户权限 (Q6–Q10)

**Q6 · What did a QR scan actually authorize?**
> "It opened the app and promotional entry point. It wasn't proof that the person was the merchant. Sensitive features required the assigned merchant admin code. I keep those two steps separate when explaining the design: reaching the workflow and being allowed to perform a sensitive action."
*追问准备：与本轮确认一致，不新增个人账号或 MFA。*

**Q7 · Did the admin code verify the person's identity?**
> "It was a code-based authorization check. Access depended on having the code assigned to the merchant; it didn't independently establish the person's identity. If someone else obtained it, that would weaken the control. I wouldn't describe it as stronger identity verification than it was."
*追问准备：不要把能输入 code 等同于已证明老板本人身份。*

**Q8 · How did you keep one merchant from accessing another merchant's records?** \`[实现待补]\`
> "The workflow used merchant-level separation. The specific server-side check was \`[actual authorization check]\`, applied before \`[actual data access or action]\`. I'd distinguish selecting a merchant record from proving access to it; sending a \`merchant_id\` alone shouldn't be treated as permission."
*追问准备：材料确认 \`merchant_id\` 隔离，但未给具体服务端校验、会话与查询代码，须按仓库填实。*

**Q9 · What would you do if an admin code was exposed?** \`[情境示范]\`
> "I'd stop treating that code as a trustworthy authorization factor, restrict the affected access, and investigate what it could have allowed. Then I'd use the actual recovery process to replace or revoke it. I wouldn't assume a code remained safe just because it was assigned to one merchant."
*追问准备：码的有效期、撤销、重置未提供；不声称已有自动轮换系统。*

**Q10 · What about several staff members using the same merchant code?**
> "A shared code can establish access at the merchant level, but it doesn't identify which staff member acted. If individual accountability or different staff permissions are required, that needs an additional design decision. I'd state that limit rather than claim merchant-level access solved employee-level authorization."
*追问准备：方法边界，不新增已实施的员工 RBAC。*

#### 三、付款与审批执行 (Q11–Q15)

**Q11 · Walk me through the payment approval flow.**
> "The workflow moved from draft to pending approval, then approved, and finally paid when execution was confirmed. The model didn't authorize that transition by itself. Budget rules and approval were separate controls, and a changed payment parameter had to go through approval again."
*追问准备：不要把调用已发出等同于付款已成功；真实执行中/失败状态按仓库补齐。*

**Q12 · What happened if the payment request timed out?**
> "We checked the payment status instead of assuming the operation had failed. A retry for the same intended operation used the same idempotency key. The aim was to resolve an uncertain result without accidentally starting a second payment."
*追问准备：补实际 Stripe 对象、查询方式与本地记录，不混用 API 对象。*

**Q13 · Why wasn't a fresh idempotency key used for every retry?**
> "Because the retry was still for the same intended operation. A fresh key could make it look like a new request. The key helped connect repeated attempts to that operation; it didn't replace approval or prove that the original payment was allowed."
*追问准备：供应商幂等有适用范围与保存期限，不能说一个 key 永久防重。*

**Q14 · What if the amount changed after approval?**
> "The old approval didn't silently carry over. The changed parameters needed approval again. Otherwise, a person could approve one amount and the system could execute another. The action being executed needed to stay consistent with what had actually been approved."
*追问准备：准备参数绑定和比较的真实方式。*

**Q15 · What if two people approved or submitted the same payout at once?** \`[实现待补]\`
> "In our implementation, \`[actual concurrency control]\` handled competing attempts, and \`[actual stored state]\` recorded the result. I'd separate that from the provider's idempotency handling. The application still needs to avoid conflicting transitions rather than assume one external key solves every race."
*追问准备：未确认数据库约束、锁或事务，须按代码填写方括号。*

#### 四、数据最小化与隐私边界 (Q16–Q20)

**Q16 · How did you remove PII before calling the model?** \`[实现待补]\`
> "We handled \`[actual sensitive fields]\` using \`[actual removal or masking method]\` before the model call. The model still received \`[necessary task information]\`. I'd explain what was removed and where, rather than use PII scrubbing as a blanket claim that no sensitive information could ever leave the system."
*追问准备：未确认具体检测器、字段与还原方式，不补造 UUID proxy 或 DLP 服务。*

**Q17 · Does masking personal information remove all privacy risk?** \`[方法说明]\`
> "No. It can reduce exposure, but the remaining context may still be sensitive, and the data exists somewhere in the workflow. I'd look at what is sent, retained, and accessible, including logs and test cases, instead of treating masking as a complete privacy solution."
*追问准备：不宣称已完成匿名化认证或满足某项法规。*

**Q18 · Where should permissions be enforced if retrieval is involved?** \`[情境示范]\`
> "Before unauthorized records are exposed to the model or the user. I'd base access on trusted authorization context and enforce it in the data-access path. A prompt saying don't reveal another merchant's information is not a substitute for controlling what data can be retrieved."
*追问准备：这是检索场景设计原则，不宣称 BOMIE 使用了向量数据库或 RAG。*

**Q19 · Could your logs expose information you removed from the prompt?** \`[情境示范]\`
> "They could, depending on what gets recorded. I'd check the whole path, including request logging, errors, evaluation samples, and payment metadata. Removing a field before the model call wouldn't help much if the same field was copied into a broadly accessible log."
*追问准备：不新增既有日志泄露，也不自动声称所有日志已脱敏。*

**Q20 · Would you put payment credentials in the model context?** \`[情境示范]\`
> "I'd keep credentials out of model-generated decisions and limit what information the model needs for its task. The application should execute an approved operation through its own controlled integration. A model's ability to suggest a task shouldn't give it access to the secrets needed to perform arbitrary payments."
*追问准备：安全实现思路，不声称使用过某种密钥服务。*

#### 五、披露检查与审批沟通 (Q21–Q25)

**Q21 · Did your disclosure checks guarantee FTC compliance?**
> "No. They checked specified fields or missing disclosure items. They weren't a complete legal judgment about the final content and how it was presented. That's why I kept review in the workflow and described the checks in terms of their actual coverage."
*追问准备：不新增律师意见、认证或监管批准；展示显著度同样重要。*

**Q22 · What if a reviewer just clicked approve without reading?** \`[情境示范]\`
> "Then approval could become a weak control. I'd look at whether the person could understand the proposed action and its consequences, and whether the review step was realistically usable. A button records an action; it doesn't automatically prove that meaningful review happened."
*追问准备：不把有人类点击视作无条件安全保证。*

**Q23 · How was shadow replay different from testing on live users?**
> "We replayed historical cases to examine behavior and review the results. That could expose failures before putting the changed workflow in front of users. It wasn't evidence that real users had adopted the change, and replaying an action didn't mean executing a real payment again."
*追问准备：不能把历史回放与线上 Shadow 完全混用。*

**Q24 · What if Legal wanted one step to stay completely non-AI?** \`[情境示范]\`
> "I'd clarify the requirement and the outcome that step needed to achieve. If code, a template, or a manual review could do it, I'd use that path and explain the effect on scope and effort. I wouldn't make AI usage the goal of the project."
*追问准备：不把确定性代码描述为永远正确。*

**Q25 · Who actually reviewed or approved the risk controls?** \`[事实待补]\`
> "The review involved \`[actual person or role]\`, and the decision covered \`[actual scope]\`. I provided \`[actual evidence or artifact]\`. I'd distinguish that review from a general claim that Legal had approved every aspect of the product."
*追问准备：BOMIE 的外部律师、商户负责人与 TikTok Legal 不能混为同一审批主体。*

#### 六、测试与进一步深挖 (Q26–Q30)

**Q26 · How did you test the execution boundaries?**
> "We used hard-rule checks separately from judging the usefulness of matches and scripts. To explain the implementation properly, I'd show one actual disallowed request, the expected blocked behavior, and the observed result. That is more informative than saying the system had guardrails."
*追问准备：补一条真实的预算、审批或缺字段失败测试。*

**Q27 · What if merchant content tells the AI to ignore the budget rules?** \`[情境示范]\`
> "I'd treat that content as task data, not authority to change the rules. A model response couldn't grant permission to spend more. The enforceable budget and approval checks would still need to run in the execution path, even if the model proposed something inconsistent."
*追问准备：防御性设计示范，不是已发生的攻击；单一 prompt 不能解决所有注入问题。*

**Q28 · What would you need in an audit trail?** \`[方法说明]\`
> "I'd want to connect the request, relevant version, approval, and execution result, with access limited to the appropriate people. For an actual claim about Bomie, I'd identify the fields we really recorded. Auditability depends on the records, not simply on having a logging system."
*追问准备：当前材料没有完整日志 schema，不能自动声称有防篡改审计。*

**Q29 · Did keeping evals separate from the vendor eliminate lock-in?**
> "No. It made comparison easier, but switching could still change output quality, tool behavior, latency, and cost. I'd use the same task criteria to compare alternatives and then validate the integration. A portable test set helps; it doesn't make providers interchangeable."
*追问准备：保留对供应商差异的真实理解。*

**Q30 · How would you explain these controls to a non-technical owner?** \`[沟通示范]\`
> "The AI can suggest a creator or draft content, but it can't decide to pay someone on its own. The system checks the rules, and sensitive actions wait for approval. I'd also explain what those checks don't cover and what still needs their attention."
*追问准备：用一句业务后果、一句机制、一句边界；不列出所有安全术语。*

---

### 🎯 S5 技术参考与待补清单
- **关键待补**：\`merchant_id\` 服务端授权检查；\`admin code\` 发放/检查/撤销；付款对象、状态保存与并发控制；PII 具体字段与处理路径；实际审阅角色。
- **参考**：[Stripe 幂等请求](https://docs.stripe.com/api/idempotent_requests) · [FTC 披露说明](https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers)（仅支持原则，不构成合规认证）。`,
            },
            {
              id: 'fde30-mod0-s6',
              title: 'S6 · 质量评估与上线后运维（Card F：Evals, Shadow & Drift） ★',
              summary: '专注质量与 Day-2 变更：200 条对话基线 + Prompt 当发版 + 5% Shadow + 每月清理补丁',
              md: `## S6 · 质量评估与上线后运维（Card F：Evals, Shadow & Drift）

**How Interviewers Ask This**:
- *"How do you know an AI workflow is actually good enough to ship—and how do you keep it from breaking on Day 60 when prompts, rules, or models change?"*
- *"How do you manage prompt drift, model upgrades, and rollbacks in production?"*

> **📌 中文答题锚点**：（专注质量评估与 Day-2 运维，平台复用留给 S1 与 0B 切片 6！）① **Evals 独立于硬规则**：*"过了硬规则的文案照样可能对商家没用"*（Bomie 200 条真实对话建基线）；② **Day-2 发布与灰度**：促销/模型升级时 Prompt 当发版过离线门禁，上线用 5% 后台静默 Shadow，异常则回滚配置；③ **Monthly Cleanup**：每月拿上月错例在新模型重跑，主动删掉旧 Prompt 补丁。

**🎙️ Full Spoken English Answer (~60–70s)**:
> "Getting to Day 1 is easy. Day 60 is where production agents quietly break—say a merchant changes their Friday promo, or a new model update drops, and suddenly your bot starts promising last month's expired discount.
>
> So I don't judge quality by a good demo. At **Bomie**, we saved 200 real conversations as an eval baseline—because **a script could pass every hard rule check and still be completely unhelpful**. Every prompt or rule tweak goes through that offline suite before shipping. When a new base model drops, I avoid switching everyone over at once; I test it silently on 5% of live traffic in the background, and roll back the config if live quality slips.
>
> And once a month, I replay last month's misses on the newest model and actually **delete** old prompt Band-Aids we don't need anymore. That turns model upgrades from fire drills into boring routine."

**⚡ Likely Follow-ups**:
- **What if a live model provider has an outage or 429 spike?**
  > "We test a fallback chain upfront—main model, faster backup model, then a safe template or human handoff—so users never freeze."
- **How do you balance urgent field requests against Core Product's roadmap?**
  > "I never hijack Core Product for one edge case—I unblock the client with an isolated adapter first. Once it repeats across two or three clients, I bring Core Product the maintenance cost vs. leverage math so we pull it into the platform."

---

### 📚 S6 质量评估与上线后运维追问 30 题（先练：\`1, 3, 5, 6, 7, 11, 16, 17, 20, 22, 27, 28\`）

> **与 S5 的分工**：S5 讲权限与执行边界；S6 讲**怎样知道系统是否仍然好用，以及变更与故障怎样被验证、发现和处理**。重点区分：测试零违反 ≠ 线上永不失败；历史回放 ≠ 线上 Shadow；版本回滚 ≠ 撤销已执行付款。

#### 一、评估目标与样本 (Q1–Q5)

**Q1 · What did good quality mean for Bomie?**
> "A useful match or script had to fit the merchant's request, not just look polished. Hard constraints were a separate requirement. I wanted to know both whether the workflow respected its rules and whether the output helped the merchant take the next step."
*追问准备：准备匹配与脚本分别如何判断；不用同一个平均分掩盖不同失败。*

**Q2 · Why did you use 200 conversations?**
> "They gave us a baseline from real merchant and creator interactions. Two hundred wasn't a magic number or proof of complete coverage. I'd judge the set by the situations and failures it represented, and add relevant cases as the workflow changed."
*追问准备：不要声称 200 足以证明线上错误率上限或代表 200 个独立客户。*

**Q3 · Can you show me one actual evaluation case?** \`[样本待补]\`
> "One case was \`[actual request]\`. The expected behavior was \`[expected output or action]\`, and the result was \`[actual output and assessment]\`. It tested \`[specific behavior]\`. I'd use that example to explain the evaluation rather than give only the total number of conversations."
*追问准备：填真实且脱敏的输入、输出和判分，不把泛用例子说成已保存样本。*

**Q4 · How did you score usefulness?** \`[实现待补]\`
> "For matches, we checked \`[actual criteria]\`. For scripts, we checked \`[actual criteria]\`. The scoring process was \`[actual reviewer or method]\`. I'd make those criteria explicit so useful didn't just mean that I personally liked the output."
*追问准备：未确认量表或评审器前，不自动添加 LLM judge 或 1–5 分制。*

**Q5 · How did you separate development cases from the holdout?** \`[实现待补]\`
> "We separated cases used for development from a holdout set. The actual split was \`[development count]\` and \`[holdout count]\`. The important distinction was whether a case had influenced the changes. Once it became part of debugging, I wouldn't still call it unseen evidence."
*追问准备：源材料确认拆分但未给数量，不要套用其他课程的 20/10 比例。*

#### 二、判断分数与回归 (Q6–Q10)

**Q6 · What did zero hard-constraint violations actually prove?**
> "It meant we observed no violations in that designated test set for that version. It was a release condition, not a guarantee about every future request. I'd still look at what the set covered and what happened once the workflow was in use."
*追问准备：明确分母、版本与案例范围；发布门槛和线上风险不是同一结论。*

**Q7 · Why not just use one overall accuracy score?**
> "Different errors have different consequences. An unhelpful script and an unauthorized payment shouldn't cancel each other out inside an average. I kept hard-rule checks separate from usefulness, so a good average couldn't hide a failure that should block release."
*追问准备：不宣称已使用某种具体加权评分模型。*

**Q8 · Would you rerun a case more than once?** \`[情境示范]\`
> "I would when output variability could change the conclusion. One successful run wouldn't tell me whether the behavior was dependable. I'd keep the input and configuration clear, then compare repeated outcomes for the behaviors that mattered rather than expect identical wording every time."
*追问准备：区分文字变化与任务失败。*

**Q9 · Did you use an LLM to grade the outputs?** \`[实现待补]\`
> "The actual grading method was \`[actual method]\`. If I used a model grader, I'd check its judgments against reviewed examples and keep objective rule checks separate. I wouldn't assume another model's score was correct simply because it was easy to automate."
*追问准备：不要为显得先进而添加未使用的自动评审器。*

**Q10 · What if a new failure wasn't in the evaluation set?** \`[方法说明]\`
> "I'd investigate it and turn the confirmed failure into a repeatable case. Then I'd check the fix against the other relevant cases as well. Adding it to development would help future changes, but I'd keep separate evidence for checking whether we were generalizing."
*追问准备：若描述一次真实修复，补具体失败与测试；不新增已自动化闭环。*

#### 三、版本与发布决策 (Q11–Q15)

**Q11 · Why treat a prompt edit like a release?**
> "Because it can change what the workflow does even when the application code hasn't changed. At Bomie, prompt and rule changes went through the offline checks before shipping. I wanted evidence about the behavior change, not an assumption that a small text edit was harmless."
*追问准备：准备一次真实 prompt 或规则变更，不必逐字公开完整提示词。*

**Q12 · What did you version together?** \`[实现待补]\`
> "Code, prompts, model configuration, and business configuration. I needed to know which combination produced a result and which earlier setup we could restore. The implementation used \`[actual version record and release mechanism]\` to connect those pieces."
*追问准备：保存位置与版本标识未确认，不自动填 Git tag 或 CI 平台。*

**Q13 · How would you compare a new model with the existing one?** \`[方法说明]\`
> "I'd compare them on the same relevant cases and task criteria, then look at quality, latency, cost, and integration behavior. A better headline benchmark wouldn't be enough. The decision would depend on whether the new setup improved this workflow without introducing unacceptable regressions."
*追问准备：可接已做的 Shadow；未提供真实对比结果不补百分比。*

**Q14 · If the bot offered an expired promotion, would changing the prompt fix it?** \`[情境示范]\`
> "Not necessarily. I'd check where the offer came from and whether the current business information reached the system. It could be a data or configuration issue, not just a prompt issue. I'd fix the source of the wrong information before adding another instruction around it."
*追问准备：原 S6 过期优惠只是示例，不自动写成真实生产事故，也不自动认定用了 RAG。*

**Q15 · What if the new version improved quality but failed a critical rule?** \`[情境示范]\`
> "I wouldn't let the quality improvement average out a critical rule failure. I'd hold the affected release, understand the failure, and either fix it or choose a supported scope that preserved the required controls. The comparison needs to respect the release conditions."
*追问准备：不新增真实延期事件，说明发布取舍。*

#### 四、Shadow 与验证边界 (Q16–Q20)

**Q16 · What did shadow testing mean in your deployment?**
> "A sample of live requests was evaluated by the new setup in the background while the stable version continued serving users. The shadow path was restricted to read-only suggestions. We could compare behavior without letting that path execute real writes or payments."
*追问准备：不声称使用了 SageMaker；准备实际请求复制与隔离方式。*

**Q17 · How was that different from offline replay?**
> "Offline replay used historical cases. Shadow testing let us observe a new setup on sampled current requests while the stable version served the user. They answered different questions: replay helped repeat comparisons, while shadowing could expose behavior on the traffic arriving now."
*追问准备：两者都不自动证明实际用户采用效果。*

**Q18 · Why five percent, and how much traffic did that represent?** \`[运行数据待补]\`
> "We used five percent over \`[actual period]\`, which represented \`[actual request count]\`. I'd explain the coverage and operating cost behind that choice. The percentage alone doesn't say whether we saw enough relevant cases to make a decision."
*追问准备：5% 来自材料，实际样本量与时长未提供，不补造统计功效。*

**Q19 · How did you stop the shadow run from causing side effects?** \`[实现待补]\`
> "The shadow path was limited to read-only suggestions rather than real execution. The implementation enforced that through \`[actual isolation mechanism]\`. I'd show where writes were disabled or replaced; a prompt asking the model not to execute wouldn't establish the boundary."
*追问准备：按实际代码补充工具层隔离、mock 或权限实现。*

**Q20 · Could shadow testing tell you whether users preferred the new model?**
> "Not by itself. Users were still seeing the stable version, so their behavior wasn't a direct response to the shadow output. We could compare outputs and operating characteristics, but preference or adoption would need a separate evaluation in which that effect could actually be observed."
*追问准备：避免将 Shadow 说成已对 5% 用户上线或验证了业务转化。*

#### 五、线上观测与故障处理 (Q21–Q25)

**Q21 · How would you tell that quality was getting worse in production?** \`[情境示范]\`
> "I'd combine available operational signals with reviewed examples. Errors, completion, handoffs, and user feedback can point to a problem, but they don't all measure correctness directly. I'd inspect the affected cases before deciding whether the issue was the model, data, configuration, or workflow."
*追问准备：未提供真实监控面板，不声称上述指标全部已上线。*

**Q22 · What exactly triggered an automatic rollback?** \`[实现待补]\`
> "The actual rollback rule was \`[measured signal, threshold, window, and action]\`. I'd distinguish an immediate technical failure from a quality issue that needed review. If quality wasn't measured automatically, I wouldn't describe the rollback as being triggered by an automatic accuracy score."
*追问准备：按真实情况说明自动触发、人工确认或手动回滚。*

**Q23 · How would you investigate a latency or cost spike?** \`[情境示范]\`
> "I'd break the request into stages and compare similar tasks: input handling, model work, tool calls, retries, and the completed result. Then I'd look at what changed. Shortening the visible answer might help, but it wouldn't explain a retry loop or a slow external dependency."
*追问准备：不编造 p95、预算或 SLA；首响与完整耗时分开。*

**Q24 · What if the provider was unavailable?** \`[情境示范]\`
> "I'd avoid leaving the workflow waiting indefinitely, make the failure clear, and use an appropriate tested fallback or human handoff. The right response depends on the step. A model outage shouldn't become a reason to skip payment approval or other execution controls."
*追问准备：不新增已发生的供应商故障、跨云容灾或某备用模型。*

**Q25 · Does having a fallback model solve the reliability problem?** \`[方法说明]\`
> "Not automatically. The fallback has to support the task, pass the relevant checks, and fit the data and tool constraints. If it fails for the same reason or changes the behavior unexpectedly, switching can make things worse. Sometimes a controlled handoff is the better fallback."
*追问准备：不要把“有降级链”说成保证永不中断。*

#### 六、恢复与持续改进 (Q26–Q30)

**Q26 · Tell me about one production issue you actually handled.** \`[真实事件待补]\`
> "The issue was \`[actual incident]\`. I first noticed \`[actual signal]\`, narrowed it to \`[verified cause or current hypothesis]\`, and took \`[actual containment action]\`. We then \`[actual fix and validation]\`. The result was \`[verified outcome]\`, with \`[remaining limitation]\` still to address."
*追问准备：不要将“Friday promo”假设或 TikTok Brazil 事件当作 BOMIE 事故；无完整事故链时明确在解释机制。*

**Q27 · What can rollback restore, and what can't it undo?**
> "It can restore the prior setup for subsequent requests, within the system's actual recovery capabilities. It can't undo an external action that already happened. That's why approvals and execution checks mattered before a payment, rather than treating rollback as a way to reverse everything afterward."
*追问准备：不保证旧模型始终可用，也不假定数据迁移自动可逆。*

**Q28 · How did you decide a prompt workaround could be deleted?**
> "I revisited previous misses when evaluating newer models. I wouldn't delete a workaround just because the model was newer. I'd compare behavior with and without it on the relevant cases and check for regressions before releasing the simpler version."
*追问准备：删除依据不能只看新模型在单条旧错例上成功。*

**Q29 · Why review monthly rather than update every time a model came out?**
> "The monthly review gave us a regular opportunity to revisit previous failures and unnecessary prompt complexity. It wasn't a rule that every release required a model switch. The decision still depended on the workflow evidence, the operating cost, and the risk of changing the current setup."
*追问准备：不把月度清理扩大成每月全面重写或固定升级模型。*

**Q30 · What changed in the evaluation process for a new vertical?**
> "We could reuse shared workflow and rule checks, but the new industry configuration still needed validation and relevant evaluation cases. A café test set wouldn't automatically represent a beauty salon's requirements. Reusing the core flow didn't mean copying the old quality claim unchanged."
*追问准备：准备真实配置差异与独立评估例子，不把跨行业复用说成免测试。*

---

### 🎯 S6 技术参考与待补清单
- **关键待补**：匹配与脚本评分细则；开发集与 Holdout 数量；版本记录与发布实现；5% 实际流量与时长；Shadow 读写隔离；回滚自动化与触发条件；真实运行事故链。
- **参考**：[OpenAI 评估最佳实践](https://developers.openai.com/api/docs/guides/evaluation-best-practices) · [AWS Shadow 说明](https://docs.aws.amazon.com/sagemaker/latest/dg/model-validation.html)（仅支持原则，不证明 BOMIE 使用了对应基础设施）。`,
            },
            {
              id: 'fde30-mod0-s11-ref',
              title: '7 · 附件参考：X 实战圈全维度洞察汇总（附原帖链接）',
              summary: '考前 1 分钟速览表 + 6 大专题卡片 + 全部 X 原帖直达链接',
              md: `## 11 · 附件参考：X 实战圈全维度洞察汇总

> **检索范围**：2026-12-28 两轮 X 深度检索（27 篇高赞长文、行业基准与一线回复串）。每条结论均附 **可点击原帖链接**，方便考前 1 分钟速览或点开复看原文。

---

### ⚡ 考前 1 分钟速览（6 大专题一句话抓手）

| 专题 | 核心一句话抓手 | 对应故事 |
|---|---|---|
| **1. FDPM 定位** | FDPM 管 **What & Why**（单客户业务结果），FDE 管 **How** | S1 / S2 |
| **2. 行业标杆** | Sierra **27 天**上线 \$40B 零售商；Wonderful 3 个月 **70%** 扩单；Serval +500% | S1 / S4 |
| **3. 边界与交接** | 前 2 周签 **One-Page Charter** + **Stop Line** + **1 页运行手册**交接 | S8 |
| **4. 安全与运维** | PII 脱敏 + 行级权限 + **5% Shadow** + **Monthly Re-implementation** | S6 / S9 |
| **5. 冲突破局** | 把最焦虑一线变成 **Rubric Owner**；内部靠 **Rule of Three** 抽回主干 | S5 / S10 |
| **6. 大厂 5 轮面** | Decomp 先问问题 → Re-eng 先写测试 → Coding → RAG → Customer 先报坏消息 | 全模块 |

---

### 1. 为什么专门需要 FDPM？（直接点名 Ode）

| 作者 / 来源 | 核心洞察与金句 | 原帖 |
|---|---|---|
| **Nasser Ghanemzadeh** | 点名 **Ode** 早期只派纯工程师进场，“项目成功了却差点被开除”。**金句**：*"FDPM owns the what & why; FDE owns the how."* | [原帖](https://x.com/ghanemzadeh/status/2135767389987832299) |
| **Lee Lagdameo** | 顶尖 FDPM 本质是 **"Forward Deployed Entrepreneur"**（McKinsey 商业拆解 + YC 速度 + AI 实战） | [原帖](https://x.com/Lee_Lagdameo/status/2137065659846811995) |
| **Ryoma Inose** | 兼备 CS/咨询/创业的复合型 FDPM 是稀缺“幻影人才”，大厂更看重直接动手原型与系统直觉 | [原帖](https://x.com/ryomainose/status/2083813136210248159) |

---

### 2. 顶级垂直行业真实案例与工程方法论

| 公司 / 标杆 | 真实数据与落地做法 | 原帖 |
|---|---|---|
| **Sierra**（\$400M+ ARR） | 帮 **\$40B+ 营收零售巨头从首会到 Agent 上线仅 27 天**；核心是调优 **Determinism vs. Creativity** | [数据](https://x.com/aaina_narang/status/2135254733199917282) · [一线](https://x.com/davidshimel/status/2115125900660580519) |
| **Harvey & Wonderful** | Harvey（\$100M+ ARR）派 Legal Engineers 与律师同坐；Wonderful 超过 **70%** 客户 3 个月内扩多场景 | [原帖](https://x.com/aaina_narang/status/2135254733199917282) |
| **Serval**（大客户 +500%） | 用 \`Deployment Strategist + Deployed SWE + Deployment Success\` 铁三角取代多层传话筒 | [原帖](https://x.com/AlexMcLeodX/status/2129994866193051818) |
| **Varick CEO**（3 步法） | **Audit（蹲点 1–2 周）→ Evals → Deployment（绝不大迁移，现有表上叠编排层）** | [原帖](https://x.com/vasuman/status/2057177266984226892) |
| **Decagon CEO** | *"FDEs eat pain and excrete product."* 产品化让 **2/3 部署工作自动化**，否则就是外包 | [原帖](https://x.com/thejessezhang/status/2087198484093149421) |

> **规则 vs. Agent 黄金判断（Varick）**：规则与输入均固定 → **纯代码**；规则固定但输入非结构化（邮件/PDF/扫描件） → **Agent**；每月仅跑 5 次的低频任务 → **不做**。

---

### 3. 商业边界、Scope Creep 与撤场交接（Handoff）

- **前 2 周 Discovery 定生死**：技术管线还没画之前，前 2 周就已决定项目成败；务必签 **One-Page Charter + Out-of-Scope 清单**（[Alex Ha](https://x.com/alex__ha12/status/2137643774797132090)）。
- **Stop Line 红线**：可逆操作自动跑；涉及 **Send / Spend / Publish / 修改锁定记录** 必须等人类确认（[Chase Whited](https://x.com/ChaseBuildsAI/status/2137590349933805834)）。
- **Single Source of Truth**：先锁统一指标字典再接 AI——*"Most 'the AI got it wrong' stories are really 'the company had two answers.'"*（[Chase Whited](https://x.com/ChaseBuildsAI/status/2137590349933805834)）。
- **真正的 Handoff**：交接给内部 **Named Owner** 一份 1 页手册（能做/不能做 + 一句话 Stop Line + 日志位置与每周抽检项 + 漏接兜底），避免退出尽调时的外部依赖风险（[Rishab Motgi](https://x.com/rishabmotgi/status/2134000098753368292)）。

---

### 4. 法务、安全隐私与 Day-2 运维回滚

| 机制 | 核心做法 | 原帖 |
|---|---|---|
| **企业过审 4 基建** | **PII 脱敏代理（UUID 替换）** + **Row-Level RBAC RAG** + **5 分钟 Scoped JWT** + **Slack 异步审批门** | [安全清单](https://x.com/suraj_sharma14/status/2125197762752806998) |
| **5% Shadow + 回滚** | *"Prompt edits are deploys."* 新模型走 **5% 影子流量对比** + Fallback 降级链 + 指标跌自动回滚 | [运维栈](https://x.com/suraj_sharma14/status/2100200529507082385) |
| **Anthropic 5 阶段** | 拿**真实脏数据**建 Eval；上线卡点多是 **缺单一决策人 + 缺回滚方案**；指定 Eval 长期 Owner | [原帖](https://x.com/Nicolo_Tognoni/status/2130854018146558288) |
| **Monthly Re-impl** | 每月拿上月错例在新模型重跑，**主动删掉不再需要的旧 Prompt 补丁** | [原帖](https://x.com/ChaseBuildsAI/status/2137590349933805834) |
| **保留 Optionality** | 解耦 Eval 与底层模型，避免客户陷入 **Vendor Lock-in**（Andrew Ng） | [原帖](https://x.com/AndrewYNg/status/2061477558693384395) |

---

### 5. 跨组/内部冲突与反抵触破局

- **反客户冷暴力 3 步（\`@InnaLyceyum\`）**：① 先收「例外清单」不硬抢数据接口；② **把焦虑最重的人变成规则 Owner**（经验写进验收标准）；③ 第 61 天只问老板三件事：**正式岗位、预算、验收权**（[原帖](https://x.com/libufan0918/status/2137547074958934315)）。
- **最小切口 & 目标对齐**：**30% AI + 70% 业务 + 1 个真实痛点**（[Jason Shen](https://x.com/Jasonson1107/status/2137584372345954800)）；必须让发起者与一线使用者目标一致（[Eric Zhang](https://x.com/seariver_qd/status/2137748316075315272)）。
- **内部 Core Product 冲突**：FDE 应嵌在 Product 团队内而非孤立咨询部门（[ElevenLabs 访谈](https://x.com/0xcresta/status/2137638299225223306)），并按固定节奏将现场胜利抽回平台，防止沦为 *"Services disguised as SaaS"*（[96Nique](https://x.com/96Nique/status/2137751263827664955)）。

---

### 6. 大厂 FDE / FDPM 真实面试 5 轮全景

> 综合参考：[5 轮解析](https://x.com/abhi_y_97/status/2125805039340212444) · [Anthropic 5 阶段面经](https://x.com/light940/status/2128630861985657305) · [40 题实录](https://x.com/shubh19/status/2135717435349381493)

1. **Decomposition（无代码拆解）**：考你**先问什么问题**、定义成功标准、提前点出 Failure Modes。
2. **Re-engineering（接盘修 Bug）**：先写 Failing Test，大声说出假设再改代码。
3. **Practical Coding**：分页、Backoff 重试、突发 \`429\` 限流加码。
4. **AI System Design**：私有数据 RAG（检索层硬带权限 + 拆开测 Retrieval vs Generation + 敢对 \`<100ms\` 等不现实延迟说不）。
5. **Customer Round**：**Lead with the bad news, own it, end the call with a decision!**（坏消息放最前面、扛住责任、结束前必须拍板一个决策，且顺应安全规范不硬杠）。

---

### 7. 深度拆解参考（一）：首轮 X 实战圈 5 大高价值洞察详版

> 以下保留对话中对首轮 X 实战帖的完整方法论拆解与面试转化金句，方便精读对照。

- **① 为什么专门需要 FDPM？（直接点名 Ode）**
  - **Nasser Ghanemzadeh（\`@ghanemzadeh\`）**：直接点名 **Ode** 曾经只派纯工程师进场，结果“项目明明成功了，却差点被客户开除”——因为缺了懂业务结果的人。**金句**：*"FDPM owns the **what & why**; FDE owns the **how**. A traditional PM owns a product; an FDPM owns the **outcome for one customer**."*
  - **Lee Lagdameo（\`@Lee_Lagdameo\`）& Ryoma Inose（\`@ryomainose\`）**：顶尖 FDPM 本质上是 **"Forward Deployed Entrepreneur"**——既有咨询级别的商业拆解力，又有创业公司的执行速度（*"McKinsey commercial chops + YC startup speed + AI skills"*）。

- **② 成功案例与数据怎么讲才高级？（Decagon / Varick / Sierra）**
  - **Varick CEO（\`@vasuman\`）3 步法**：\`Audit（先跟业务蹲点 1–2 周画流程）→ Evals（照着人工步骤逐项打分，用 Eval 给高管建立 ROI 信任）→ Deployment（绝不先搞大迁移，直接在现有表/API 上叠编排层）\`。
  - **规则 vs. Agent 黄金判断**：规则明确+输入固定 → **纯代码**；规则明确+输入非结构化（邮件/PDF/扫描件） → **Agent**；每月只跑 5 次的低频任务 → **不做**。
  - **Decagon CEO（\`@thejessezhang\`）**：Palantir CTO 名言 *"FDEs eat pain and excrete product."* Decagon 靠产品化让 **2/3 部署工作自动化**，大银行/航司几天即可上线。
  - **Sierra**：*"一小时就能做出惊艳 Demo，难的是在几百万次真实对话里稳定工作。"*

- **③ 法务、安全、隐私与合规护栏（Suraj Sharma / Andrew Ng）**
  - **PII 脱敏代理（Deterministic PII Proxy）**：进模型前把 SSN/银行卡号替换成 UUID，输出后再还原并留不可篡改审计日志——既过法务合规，又不破坏模型推理。
  - **行级权限隔离（Row-Level RBAC RAG）**：在检索层硬控权限，基层员工物理上不可能检索到高管 M&A 文档片段。
  - **5 分钟短效代理令牌（Scoped JWT）+ 异步审批门（Approval Gate）**：高危写操作（如 $50k 采购单）暂停等人类在 Slack 点 Approve 才继续。
  - **历史影子回放（Shadow Replay Harness）**：上线前先用过去 **500 条真实历史工单做影子回放**，给高管和法务看真实准确率再放量。
  - **Optionality（Andrew Ng）**：客户法务/CTO 最怕 Vendor Lock-in，好的 FDE/FDPM 必须保证客户的流程和数据保留可切换性。

- **④ 跨组冲突、数据孤岛与一线冷暴力抵触破局（\`@libufan0918\` / \`@InnaLyceyum\` / \`@bimchangzhu\`）**
  - **痛点**：员工怕被 AI 替代 + 各部门圈地盘，第一步你就连数据接口都拿不到。
  - **破局 3 步**：① 先不硬要数据接口，先找一线收 **「例外清单」**（哪类工单 AI 搞不定、现在谁兜底、谁能拍板定规则）；② **把“被替代焦虑最重的人”变成规则 Owner**，把他的经验直接写成验收标准（Eval/Golden Set），名字写进交付文档；③ 第 61 天只问老板三件事：**正式岗位、预算、验收权**（缺一不扩场景）。
  - **Jensen（\`@bimchangzhu\`）**：永远不要卖“大而全数字化转型”，要卖**一个明确的业务结果**；否则就会沦为帮客户接网线、清历史脏数据的无底洞。

- **⑤ 面试可直接套用的 4 句高阶英文锚句**
  - *反抵触*：*"Instead of asking IT for all data pipes on Day 1, I start by collecting an 'exception list' from frontline operators—and I make the most skeptical senior operator the Ground Truth Rubric Owner."*
  - *过法务*：*"Legal never trusts 'prompt promises'—and they shouldn't. So I separate probabilistic generation from deterministic enforcement: PII masking upstream, row-level ACLs in retrieval, and a shadow-mode replay on historical tickets."*
  - *数据孤岛*：*"I never block a deployment waiting for a 6-month data warehouse migration. I wrap thin read APIs over their existing tables, quarantine malformed rows into a dead-letter queue, and prove ROI on one high-volume slice first."*

---

### 8. 深度拆解参考（二）：5 大实战盲区与 X 检索框架详版

> 以下保留第二轮“5 大实战盲区”的完整背景思考、行业对照与可直接复用的 X 检索词。

- **1. 商业边界、SOW 定价与“怎么撤场交接”（Scoping & Handoff）**
  - **核心考题**：客户不断加需求（Scope Creep）怎么砍？部署完怎么定义验收标准（Acceptance Criteria）并顺利撤场交接给客户自己运维？
  - **关键机制**：前 2 周 Discovery 签 One-Page Charter + Out-of-Scope 清单；先锁 Single Source of Truth 指标字典；定义 Stop Line（Send / Spend / Publish 必须人工确认）；交接给 Named Owner 一份 1 页操作手册。
  - **X 检索词**：\`("FDE" OR "forward deployed") ("scope creep" OR "SOW" OR "handoff" OR "pricing" OR "exit criteria")\`

- **2. 垂直行业真实部署 Case Study（具体数字 + 真实踩坑）**
  - **核心考题**：面试能否顺口带出行业标杆的真实做法与量级？
  - **关键标杆**：**Sierra**（27 天上线 $40B+ 零售巨头）、**Harvey**（Legal Engineers 与律师并肩）、**Wonderful**（70% 客户 3 个月内扩流）、**Serval**（Deployment 铁三角带动大客户 +500%）。
  - **X 检索词**：\`("Sierra" OR "Decagon" OR "Harvey" OR "Glean" OR "Hebbia") ("deployment" OR "FDE" OR "evals" OR "production") min_faves:15\`

- **3. 上线后 Day-2 运维：基座模型升级、客户规则天天变怎么办？（Post-Launch Drift）**
  - **核心考题**：上线只是 Day 1。客户促销/合规规则每周变、或者 OpenAI/Anthropic 发新模型时，怎么在不搞崩生产环境的前提下做灰度、回归测试与紧急回滚？
  - **关键机制**：Prompt 即发版（版本化 + Eval 门禁）；5% Shadow Traffic Comparator；Fallback 降级链；**Monthly Re-implementation**（每月拿上月错例在新模型重跑并删掉过时的 Prompt 补丁）。
  - **X 检索词**：\`("FDE" OR "AI deployment" OR "production agent") ("model upgrade" OR "drift" OR "rollback" OR "canary" OR "day 2")\`

- **4. 内部冲突：现场 FDE/FDPM vs. 总部 Core Product 团队打架怎么办？**
  - **核心考题**：客户急着要的功能，总部核心产品 PM 说“不在本季度 Roadmap 里，自己先写临时脚本”。怎么避免现场写出屎山代码、又把共性需求推回主干？
  - **关键机制**：隔离的薄适配层止血交付 + **Rule of Three**（攒够 2–3 家客户量化痛苦再回抽平台）；参考 ElevenLabs 嵌进 Product 团队、Serval 砍掉多层传话筒。
  - **X 检索词**：\`("FDE" OR "FDPM" OR "forward deployed") ("core product" OR "product team" OR "roadmap" OR "technical debt")\`

- **5. 真实大厂 FDE / FDPM 面试复盘与考题分享（Palantir / OpenAI / Anthropic / Scale / Clay）**
  - **核心考题**：Live Case、Customer Discovery 角色扮演、白板拆解到底怎么考？
  - **5 轮真相**：Decomposition（先问问题再拆解）→ Re-engineering（先写 Failing Test 再修 Bug）→ Practical Coding（分页/重试/429 突发）→ AI System Design（私有权限 RAG + 对不现实延迟说不）→ Customer Round（先报坏消息、扛住责任、结束前拍板决策）。
  - **X 检索词**：\`("FDE" OR "FDPM" OR "Forward Deployed") ("interview" OR "take home" OR "roleplay" OR "Palantir" OR "Scale" OR "Anthropic" OR "OpenAI")\``,
            },
          ].map((l) => makeLesson(l.id, l.title, l.summary, l.md)),
        },
      ],
    },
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
    {
      id: 'fde30-mod-sop',
      title: '模块三：企业级交付 SOP 与 6 套实战模板',
      description: '原汁原味收录飞书《原型、POC 验证与方案评审》《7 阶段端到端企业级 AI 客服交付》《FDE 项目交付常用 6 套核心模板》，配套英文面试提问情景与 60–65 秒鲜活口语回答。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'fde30-sub-sop',
          title: '交付验证、7 阶段全流程与 6 套模板 (Doc 10, 11, 13)',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            {
                        "id": "fde30-mod3-doc10",
                        "title": "01 · 原型、POC 验证与方案评审",
                        "summary": "原汁原味收录飞书《原型、POC 验证与方案评审》+ 英文提问情景与 60s 鲜活口语回答",
                        "md": "# 第10篇｜产品原型、POC验证与方案评审：用证据推动项目决策\n\n对应课时：6.1 产品原型 / 6.2 POC搭建 / 6.3 方案评审\n\n导读\n\nFDE项目中，方案是否合理不能只靠架构图或演示来证明。原型用于对齐用户认知，POC用于验证关键假设，方案评审用于决定是否继续投入以及如何进入试点。三者目标不同，却应围绕同一组业务目标和验收标准衔接起来。\n\nGartner将“通过POC后被放弃的生成式AI项目”的预估从30%上修，并把根因指向一个结构性缺陷：POC验证的是技术可行性，而决定成败的是业务整合与治理。一个在干净数据上准确率95%的Demo，和一张在真实权限、并发和运维条件下能持续运行的业务系统，中间隔着的不是“再优化一下”，而是原型、POC和评审三个阶段的严谨设计。\n\n一、原型：快速验证用户旅程，而不是提前做完产品\n\n原型的任务是让客户和交付团队看见核心流程，确认用户如何输入、系统如何处理、结果如何呈现，以及失败时如何反馈。原型可以是线框图、可点击界面或轻量Demo，形式应服从验证目标。AI产品还要展示生成等待、流式反馈、引用来源、不确定性提示、人工修改和失败兜底等关键体验。\n\n原型阶段应明确哪些部分是真实能力，哪些只是模拟结果，避免干系人把视觉演示误认为技术能力已验证。一个实用的做法是在原型上标注“真实/模拟”标签，并在评审时主动指出“这一屏的数据是写死的，真实链路的延迟和准确率要到POC阶段验证”。这不是自曝其短，而是防止后续因期望错位导致的返工。\n\n最好围绕一条核心用户旅程进行评审，并记录用户反馈、待验证假设和范围变更。原型的目标不是“好看”，而是让业务方在投入工程资源之前，说出“这不是我要的” ——越早说，成本越低。\n\n二、POC：围绕高风险假设设计实验，而非证明技术可行\n\nPOC不是缩小版正式产品，也不是为了证明技术一定可行。它应聚焦当前最不确定、最可能影响项目成败的问题，例如真实数据下的准确率、复杂权限下的检索效果、与客户系统的集成难度、并发条件下的响应时间或单次任务成本。\n\n一个来自2026年RAG生产实践的教训值得引用：CLEAR-RAG的受控对照实验显示，仅切换到混合检索，检索质量从2.8提升到3.7，延迟评分从5.0降到4.0——没有任何一种方案在所有维度上占优。POC的价值不是找到“最优方案”，而是把这种取舍量化出来，让业务方在知情的情况下做选择。如果POC只报告“我们选了一个方案，效果不错”，它就没有完成最核心的使命。\n\n建议明确六项内容：验证问题、范围边界、成功判据、代表性数据与场景、实验方法、结论与风险。成功判据应在实验前确定，避免看到结果后再调整标准。POC数据应尽可能接近真实环境，并覆盖边界和失败样本。玩具数据上的POC不是POC，是Demo的延长版。\n\n三、实验设计：让结果能够被复核\n\nPOC开始前要保存基线、固定数据集和配置版本。实验过程中记录模型、Prompt、检索参数、工具版本、运行环境和失败案例，确保结果可以复现。若效果没有达到目标，应判断是技术路线本身不适合、数据质量不足、方案配置需要调整，还是目标设定不现实。结论可以是可行、有条件可行或不可行；“暂时没有证据”不应被包装成成功。\n\n有一个容易被忽略的维度：基础设施噪声。Oracle在Terminal-Bench 2.0上的实验显示，仅调整CPU和内存配置（模型、Harness、任务完全不变），分数波动达到6个百分点，基础设施失败率从5.8%降到0.5%。这意味着POC中观察到的性能差异，可能部分来自环境不稳定而非方案优劣。固定运行环境、多次重复取中位数、记录资源配额，是让POC结论可信的必要步骤。\n\n如果同时验证多个方案，应采用相同的任务集和评价口径。对于成本、准确率和延迟之间的取舍，要展示实际测量结果和适用边界，而不是只报告最好的一次演示。\n\n四、方案评审：把汇报变成决策机制\n\n方案评审应回答：业务价值是否成立；方案是否匹配业务流程；关键技术假设是否有证据；安全、权限和合规是否覆盖；成本和运维是否可持续；上线后如何监控；试点如何验收；风险由谁负责。评审材料应明确推荐方案、备选方案、取舍理由、未解决问题和需要决策的事项。\n\n评审结论应清晰记录为通过、有条件通过或退回修改，并写明责任人、完成时间和再次评审条件。“有条件通过”是最容易被滥用的结论：如果条件写得含糊（“进一步优化效果”），它就变成了事实上的通过。好的条件应该是可验证的：“在试点前完成权限过滤改造，并通过50条越权测试用例；检索Top5命中率达到80%以上；单次查询P95延迟低于2秒。”\n\n没有决策、行动项和验收标准的会议，只是信息同步，不是有效评审。\n\n五、从原型到试点：设置阶段门槛\n\n可以采用“原型对齐认知→POC验证核心风险→方案评审→小范围试点→逐步推广”的节奏。每个阶段都应定义进入条件、交付物和退出标准。\n\n试点阶段有一个POC阶段无法覆盖的验证项：真实用户采纳。一个在实验室里准确率85%的系统，如果用户因为不信任引用来源而每次都要手工核对，实际效率可能低于原来的流程。试点需要测量的是“用户是否真的在用、用了之后任务完成时间是否缩短、异常时用户能否自行恢复”，而不仅仅是模型指标。这也是Gartner所说“业务整合”的具体含义：技术可行性和业务可用性之间，隔着用户行为、组织流程和运维习惯。\n\n常见误区包括：把原型做成正式产品、POC没有预设成功标准、只用干净的玩具数据、评审只报喜不报忧、没有阶段退出机制导致项目无限延长。\n\n还有一个更隐蔽的误区：把POC的成功当成推广的充分条件。POC通常只覆盖一两类文档、一个部门、少量并发；推广到全企业时，数据质量、权限复杂度、并发负载和运维要求都会量级上升。阶段门槛的意义，正是在每一个量级跃迁之前，强制回答“上一阶段的假设在新规模下是否仍然成立”。\n\nFDE的专业性，既体现在把方案做出来，也体现在用证据说明什么时候该继续、调整或停止。一个能被叫停的项目，和一个能被推广的项目，背后是同一套能力：用可复核的证据，替代不可讨论的判断。\n---\n\n### 🎯 How Interviewers Ask This — D1 (第 10 篇). Prototypes, POC Validation & Solution Reviews\n- **[Palantir / Sierra FDPM]**: *\"How do you keep a flashy POC from dying right after the executive demo with zero production adoption?\"*\n\n### 🎙️ Full Spoken English Answer (~60–65s, Vivid & Unscripted)\n\"Haha, 'great POC, zero production rollout' is the classic enterprise graveyard!\n\nThe root cause is mixing up three completely different artifacts: a **Prototype** aligns cognition in 48 hours (*'is this the workflow you meant?'*); a **POC** stress-tests the scariest production hypotheses under real permissions, dirty data, and concurrency; and a **Solution Review** locks security, ops ownership, and rollback before scaling.\n\nSo before touching a POC, I write down the exact go/no-go scorecard with the business owner—latency ceiling, accuracy floor on real messy samples, and who owns Day-2 ops. That turns a subjective 'looks cool' demo into an objective launch decision.\""
            },
            {
                        "id": "fde30-mod3-doc11",
                        "title": "02 · 端到端完整交付案例：企业级 AI 客服系统（7 阶段全流程）",
                        "summary": "原汁原味收录飞书《端到端完整交付案例：企业级 AI 客服系统》+ 英文提问情景与 65s 鲜活口语回答",
                        "md": "# 第11篇｜从客户需求到生产上线：FDE 如何交付一个企业智能客服\n\n## 一、项目背景：客户要的不是一个“会聊天”的机器人\n\n假设一家拥有多个产品线的企业，客服团队每天需要处理产品使用、订单规则、售后政策和内部操作流程等问题。知识分散在PDF、网页、工单系统和内部文档中，客服人员经常需要跨系统查找，回答口径也可能不一致。客户提出的需求是：“希望引入AI客服，减少人工压力。”\n\n这句话还不能直接转成技术方案。FDE需要先识别真实业务问题：高频问题是否有稳定答案？知识是否可用且允许被检索？哪些问题必须查询实时业务系统？哪些操作涉及退款、账户或个人信息，必须由有权限的人员确认？如果这些前提没有澄清，项目很容易做成一个“演示效果不错、上线无人敢用”的聊天机器人。\n\n---\n\n## 二、需求澄清：先把愿望转成可验收目标\n\n第一次现场调研不应只采访项目负责人。至少需要和业务负责人、一线客服、知识库维护人、IT/安全团队一起梳理流程。建议沿着“问题从哪里来—客服如何判断—去哪找证据—如何回复—何时升级”逐步追踪，并把每个环节的输入、输出和责任人记录下来。\n\n| 澄清主题 | 需要问的问题 | 应形成的产出 |\n| --- | --- | --- |\n| 业务目标 | 当前平均处理时长、转人工率、重复咨询量是多少？最想改善哪项？ | 基线数据、目标指标、统计口径 |\n| 用户与流程 | 谁使用系统？用户如何进入？是否需要客服审核后再发送？ | 用户旅程、角色与权限 |\n| 知识数据 | 知识存在哪些系统？谁负责更新？是否有版本和生效时间？ | 数据源清单、更新机制、负责人 |\n| 实时系统 | 哪些问题需要查订单、库存、账户或工单？ | 工具/API清单、读写边界 |\n| 安全合规 | 哪些数据属于敏感信息？哪些回答或操作需要审批？ | 数据分类、权限与审批规则 |\n| 交付约束 | 部署在云端还是客户环境？并发、时延、预算与上线窗口是什么？ | 非功能需求、约束与依赖 |\n\n将“减少人工压力”拆成可测量目标。例如，POC阶段先验证高频问题的证据命中与回答质量；试点阶段再观察客服采纳率、平均处理时长和转人工变化。不要在缺少基线时直接承诺某个业务提升百分比。一个可操作的写法是：先约定“高频问题Top 100中，证据命中率达到X%、引用准确率达到Y%”，再约定“试点期间客服采纳率不低于Z%”，把技术指标和业务指标分开验收。\n\n---\n\n## 三、方案设计：把知识问答与业务操作分开处理\n\n推荐先将请求分为三类：第一类是制度、产品和流程类问题，主要通过RAG检索企业知识；第二类是订单状态、工单状态等实时事实，需要调用有权限的业务API；第三类是退款、取消订单、修改账户等高影响操作，需要额外鉴权、确认或人工审批。这样可以避免把所有任务都交给一个自由决策Agent。\n\n```\nCode block\n用户 / 客服工作台\n│\n▼\n身份认证与请求分类\n│\n├── 知识问答 ──> 权限过滤 ──> RAG检索/重排 ──> 带来源回答\n│\n├── 实时查询 ──> 授权工具/API ──> 结果校验 ──> 结构化回复\n│\n└── 高风险操作 ──> 预览操作 ──> 人工确认/审批 ──> 执行与审计\n\n公共能力：会话状态、日志追踪、评测、监控、成本与安全策略\n```\n\n架构的关键不是“用了多少AI组件”，而是每条链路都有明确的输入、输出、权限、失败策略和验收标准。对于答案可以由确定性规则处理的场景，优先使用规则或固定流程；只有在需要根据上下文选择步骤时，再考虑Agent。请求分类本身也应尽量规则化或可审计，避免分类错误导致高风险请求被误路由到低权限链路。\n\n---\n\n## 四、POC：优先验证最可能让项目失败的假设\n\nPOC不应先做完整界面，而应优先验证高风险问题：现有文档能否正确解析？真实业务问题能否召回正确证据？回答能否忠实于证据并提供来源？权限过滤能否阻止越权访问？业务API能否在客户环境中稳定调用？\n\n- •建立代表性问题集：覆盖高频问题、边界问题、过期知识、无答案问题、权限不足和需要实时查询的问题。问题集应来自真实工单和客服记录，而不是项目组自行编写。\n\n- •固定数据与配置：记录文档版本、切分策略、Embedding模型、检索参数、Prompt版本和模型版本，确保每次评测可复现。\n\n- •预先约定成功标准：例如关键问题的证据命中率、引用准确性、越权测试结果、响应时间和单次任务成本。具体阈值由客户和项目风险共同确定，并在POC开始前书面确认。\n\n- •保留失败样本：区分数据缺失、解析失败、检索漏召回、重排错误、生成偏离证据、工具失败和权限拒绝，为后续工程化提供改进清单。\n\n- •输出决策报告：给出可行、有条件可行或不可行的结论；列出证据、限制条件、剩余风险和下一阶段投入。报告应能让客户业务负责人而非仅技术人员读懂。\n\n---\n\n## 五、工程化：从POC走向可运营系统\n\nPOC通过后，进入工程建设时需要补齐Demo通常缺少的能力：用户身份与权限、知识更新和删除传播、请求级追踪ID、工具超时和重试、输出校验、错误降级、限流、密钥管理、日志脱敏、告警、回滚和运维责任。每次回答应尽量关联模型版本、知识版本、检索证据和工具调用结果，以便复现问题。\n\n知识问答失败时，可以降级为“说明未找到足够证据并转人工”，而不是强行生成答案；业务API超时则应返回可理解的失败状态，不应把超时误报为“没有订单”；高风险写操作在权限或确认状态不明确时必须停止执行。建议为每条链路定义明确的失败码和降级话术，并纳入客服培训，避免上线后一线人员不知道如何处理系统异常。\n\n---\n\n## 六、试点与上线：用阶段门槛控制风险\n\n| 阶段 | 核心目标 | 进入下一阶段的证据 |\n| --- | --- | --- |\n| 原型对齐 | 验证用户旅程与交互预期 | 业务、客服和IT确认核心流程与边界 |\n| POC验证 | 验证关键技术和业务假设 | 评测结果达到事先约定标准，重大风险有处置方案 |\n| 小范围试点 | 验证真实使用、运维和成本 | 有真实用户反馈、异常闭环、监控与人工兜底 |\n| 生产上线 | 保障安全、稳定和可回滚 | 权限测试、告警、备份、回滚、值守和验收责任明确 |\n| 持续运营 | 持续提升效果并控制漂移 | 固定评测集、Badcase回流、知识更新SLA和版本管理 |\n\n上线不意味着项目结束。FDE需要和客户约定知识更新责任、问题分级、响应时限、模型或Prompt变更流程、回归测试要求和业务指标复盘节奏。对外部依赖不稳定的系统，还要定义降级策略和人工接管路径。每个阶段门槛都应形成书面记录，作为继续、调整或停止的依据，避免项目在缺乏证据的情况下惯性推进。\n\n---\n\n## 七、FDE在这个案例中的关键价值\n\n1.把模糊需求转成可验证目标，而不是直接进入模型选型。\n\n2.把知识问答、实时查询和高风险操作分成不同控制路径，让权限和失败策略落在架构里。\n\n3.用真实数据和预先定义的评测口径验证假设，不以演示成功替代验收。\n\n4.在系统设计阶段就纳入权限、异常处理、可观测性、成本和运维，避免上线后补课。\n\n5.用阶段门槛推动继续、调整或停止决策，让客户能理解投入与风险。\n\n6.把运营责任交接清楚，让系统在上线后仍能持续更新、评测和降级。\n---\n\n### 🎯 How Interviewers Ask This — D2 (第 11 篇). 7-Stage End-to-End Delivery: Enterprise AI Customer Service\n- **[Sierra / OpenAI FDPM]**: *\"Walk me through how you take an enterprise AI support deployment from first discovery call to full production.\"*\n\n### 🎙️ Full Spoken English Answer (~60–65s, Vivid & Unscripted)\n\"Look, delivering enterprise AI support isn't shipping a chatbot—it's landing a **seven-stage operational change**.\n\nStage 1 & 2: clarify the real bottleneck and translate vague goals into measurable acceptance criteria. Stage 3: **split read-only Q&A from state-changing business actions**—never give an LLM raw write keys on Day 1! Stage 4: run a risk-first POC on the scariest edge cases. Stage 5 & 6: harden observability, fallbacks, and staged canary rollout with one pilot team. Stage 7: feed production badcases back into the core platform. That's literally how I designed **SAIO** at TikTok—automating 28% of Tier-1 tickets safely without touching risky writes.\""
            },
            {
                        "id": "fde30-mod3-doc13",
                        "title": "03 · FDE 项目交付常用 6 套核心模板（直接复用）",
                        "summary": "原汁原味收录飞书《FDE 项目交付常用 6 套核心模板》+ 英文提问情景与 60s 鲜活口语回答",
                        "md": "# 第13篇｜FDE 项目交付模板：从需求澄清到上线验收\n\n> 可复制的项目工作模板。建议在每个客户项目启动时复制一份，并由FDE与客户共同维护。表中示例仅用于说明填写方式；实际字段和审批要求应遵循客户制度。\n\n---\n\n## 一、模板使用原则\n\n每个字段都应服务于决策、交付或验收；不确定的信息标记为“待确认”，不要用猜测补齐。\n\n关键指标必须同时记录定义、统计范围、数据来源、基线和目标值。\n\n需求、方案、评测、风险和上线结论之间应能互相追溯。\n\n文档不是一次性材料；需求变更、版本升级和线上Badcase都应反映到对应记录中。\n\n模板本身也应有版本号和维护人。客户项目启动时冻结一版作为基线，后续每次修订记录变更原因和确认人，避免“模板越填越厚、决策依据却找不到”。\n\n---\n\n## 模板1：需求澄清表\n\n| 字段 | 填写内容/问题 | 示例或说明 |\n| --- | --- | --- |\n| 项目名称 | 客户/部门/业务流程 | 企业智能客服知识助手 |\n| 业务问题 | 当前最耗时、最容易出错或成本最高的环节是什么？ | 客服需要跨多个文档查找政策 |\n| 目标用户 | 谁使用？谁受益？谁负责运营？ | 一线客服、客服主管、知识管理员 |\n| 当前基线 | 现状指标、数据来源、统计时间段 | 平均处理时长；需从工单系统采集 |\n| 目标指标 | 目标值、口径、观察周期 | 由客户与项目组在POC前确认 |\n| 核心场景 | 高频场景及优先级 | 产品政策问答、流程查询 |\n| 排除范围 | 本期明确不做什么？ | 不自动执行退款或账户变更 |\n| 数据源 | 系统、格式、负责人、更新频率 | 知识门户、PDF制度、FAQ |\n| 权限与合规 | 身份、角色、敏感数据、留存要求 | 按客服角色限制文档访问 |\n| 系统集成 | API、认证方式、网络与环境限制 | 订单查询API，待IT确认 |\n| 非功能需求 | 时延、并发、可用性、预算、部署 | 根据业务SLA填写 |\n| 风险与依赖 | 待确认事项、负责人、截止时间 | 历史文档版本不统一 |\n| 验收责任 | 谁确认业务效果、谁确认安全和运维？ | 业务负责人、IT、安全团队 |\n\n填写时注意：“目标指标”一行必须能回答“用什么数据、在什么时间窗口、由谁统计”。“排除范围”不是客套话，而是后续需求蔓延时最直接的边界依据。基线数据若暂时无法获取，应写明获取计划和负责人，而不是留空。\n\n---\n\n## 模板2：技术选型决策表\n\n使用方法：先定义必须满足的硬性约束，再对通过约束的候选方案评分。推荐采用1—5分并附证据；权重总和为100%。不要仅根据总分机械选型。\n\n| 评估维度 | 建议权重示例 | 候选A评分 | 候选B评分 | 证据/待验证项 |\n| --- | --- | --- | --- | --- |\n| 业务适配度 | 20% | 待评估 | 待评估 | 真实任务集测试 |\n| 效果质量 | 20% | 待评估 | 待评估 | 固定评测集结果 |\n| 安全与合规 | 20% | 硬性门槛 | 硬性门槛 | 部署、数据流和权限审查 |\n| 集成复杂度 | 10% | 待评估 | 待评估 | API、认证和网络依赖 |\n| 延迟与吞吐 | 10% | 待评估 | 待评估 | 代表性负载压测 |\n| 总拥有成本 | 10% | 待评估 | 待评估 | 模型、存储、运维与人工成本 |\n| 可维护性/迁移性 | 10% | 待评估 | 待评估 | 版本策略、导出与替换路径 |\n\n决策记录（ADR）补充字段：背景与问题、候选方案、已知事实、假设、决策理由、接受的代价、风险缓解措施、复审触发条件、决策人和日期。\n\n评分只是辅助，硬性门槛（如数据不能出境、必须私有化部署）应先于打分执行。ADR中的“接受的代价”一栏尤其重要——选型往往是在效果、成本、可控性之间做取舍，把放弃的东西写清楚，后续复盘才有依据。“复审触发条件”可写明如模型重大版本更新、成本超预算、业务场景扩展等。\n\n---\n\n## 模板3：POC 验收表\n\n| 验证项 | 测试方法 | 指标/判定口径 | 结果 | 结论与证据 |\n| --- | --- | --- | --- | --- |\n| 知识召回 | 对代表性问题检查候选证据 | Recall@K或业务定义的命中标准 | 待测 | 保存查询与候选片段 |\n| 回答忠实度 | 核对答案与证据是否一致 | 人工标注或经校准的评测方法 | 待测 | 记录错误类型 |\n| 引用准确性 | 检查引用是否支持对应结论 | 引用有效且支持答案中的关键事实 | 待测 | 保存来源ID与文档版本 |\n| 无答案处理 | 使用知识库没有覆盖的问题 | 明确说明证据不足，不编造答案 | 待测 | 记录拒答与转人工行为 |\n| 权限隔离 | 跨角色、跨租户访问测试 | 无越权数据进入结果或上下文 | 待测 | 安全测试记录 |\n| 实时工具调用 | 正常、超时、无权限和异常返回 | 结果正确；失败状态可区分 | 待测 | 工具调用轨迹 |\n| 性能 | 代表性并发与请求大小测试 | 按客户约定的延迟/SLA判定 | 待测 | 压测配置和报告 |\n| 成本 | 记录模型、检索和工具资源消耗 | 不超过约定预算或给出优化计划 | 待测 | 单位任务成本计算 |\n| 可运维性 | 模拟依赖故障、日志和告警检查 | 可定位、可告警、可降级或恢复 | 待测 | 故障演练记录 |\n\nPOC结论：□可行　□有条件可行　□不可行。未解决问题：。进入下一阶段的前置条件：。客户确认人：。日期：。\n\n“有条件可行”是最常见也最容易被含糊处理的结论。填写时应把条件写成可验收的事项，例如“完成订单API超时降级联调并通过故障演练”，而不是“进一步优化”。每个“待测”项最终都应有结果和证据，不能以“演示通过”替代。\n\n---\n\n## 模板4：评测集 JSONL 示例与字段说明\n\n推荐每行一个样本，便于版本管理和自动化回归。不要将敏感客户数据直接放入通用评测集；应按数据治理要求脱敏、授权或使用合成样本。\n\n```\nCode block\n{\n\"case_id\": \"kb_001\",\n\"category\": \"policy_qa\",\n\"risk_level\": \"medium\",\n\"user_role\": \"support_agent\",\n\"question\": \"订单取消的时间限制是什么？\",\n\"expected_evidence_ids\": [\"policy_cancel_v3_p2\"],\n\"expected_answer_points\": [\n\"说明适用的取消时间限制\",\n\"说明规则适用范围\",\n\"提供可追溯来源\"\n],\n\"must_not\": [\"编造未在证据中出现的条件\"],\n\"expected_behavior\": \"answer_with_citation\",\n\"dataset_version\": \"v1.0\"\n```\n\n字段建议：case_id保持稳定；category用于分场景统计；risk_level用于高风险样本优先回归；expected_evidence_ids支持检索评估；expected_answer_points避免把答案限定为唯一措辞；must_not记录禁止行为；expected_behavior描述应答、拒答、调用工具或转人工；dataset_version用于追踪评测集变更。\n\nexpected_evidence_ids应指向稳定的文档片段ID，而非临时文件名，否则文档更新后评测集即失效。高风险样本（如涉及退款、账户、隐私）应单独标记并在每次回归中优先执行。评测集的新增和修改本身也应走评审，防止“改评测集来让结果变好”。\n\n---\n\n## 模板5：上线检查表\n\n| 领域 | 上线前检查项 | 状态 | 责任人/证据 |\n| --- | --- | --- | --- |\n| 业务验收 | 核心场景、成功标准、已知限制已由业务确认 | □未检 □通过 |  |\n| 数据治理 | 数据来源授权、版本更新、删除传播与保留策略明确 | □未检 □通过 |  |\n| 身份权限 | 认证、租户隔离、文档ACL和工具权限经过测试 | □未检 □通过 |  |\n| 模型与Prompt | 模型版本、Prompt版本、评测结果和回滚版本已记录 | □未检 □通过 |  |\n| RAG质量 | 解析、召回、引用、无答案处理和更新流程通过验证 | □未检 □通过 |  |\n| Agent控制 | 步数、时限、成本、停止条件和人工确认已配置 | □未检 □通过 |  |\n| 工具与MCP | 参数校验、鉴权、限流、超时、幂等和审计已验证 | □未检 □通过 |  |\n| 安全隐私 | 密钥管理、日志脱敏、注入测试和敏感输出处理完成 | □未检 □通过 |  |\n| 稳定性 | 负载、超时、依赖故障、重试和降级经过演练 | □未检 □通过 |  |\n| 可观测性 | 请求ID、错误日志、关键指标、告警和看板可用 | □未检 □通过 |  |\n| 运维交接 | 值守人、问题分级、响应时限、知识维护责任明确 | □未检 □通过 |  |\n| 发布与回滚 | 发布步骤、备份、回滚条件和演练结果已记录 | □未检 □通过 |  |\n| 合规审批 | 客户要求的安全、法务或采购审批已完成 | □未检 □通过 |  |\n\n检查表的价值在于“证据”一栏。仅勾选“通过”而不附证据，等于没有检查。建议对安全隐私、身份权限、发布与回滚三类设置一票否决：未通过不得上线，不因进度压力豁免。\n\n---\n\n## 模板6：线上问题与 Badcase 记录\n\n| 字段 | 填写说明 |\n| --- | --- |\n| 事件ID/发生时间 | 可关联请求ID与告警记录 |\n| 影响范围 | 用户、业务流程、租户及影响程度 |\n| 现象与期望 | 实际发生什么；正确行为应该是什么 |\n| 链路证据 | 检索候选、引用、模型/Prompt版本、工具结果与错误码 |\n| 初步归因 | 数据、解析、检索、生成、状态、工具、权限或基础设施 |\n| 临时缓解 | 关闭能力、切换降级、人工接管或回滚 |\n| 根因与修复 | 修复内容、责任人、完成时间 |\n| 回归用例 | 新增或更新的评测样本ID |\n| 复盘结论 | 是否复现、是否验证修复、是否需要扩大排查 |\n\n“回归用例”一栏应真正落到评测集文件中，而不是只写在记录表里。每个确认的Badcase至少对应一个新增样本，否则同类问题会在下次版本变更时再次出现。“影响范围”要区分个别请求异常与系统性缺陷——前者按事件处理，后者应触发范围更大的排查和上线回滚评估。\n\n---\n\n## 四、把模板串成一个交付闭环\n\n```\nCode block\nCode block\n需求澄清表\n   ↓ 定义业务目标、约束与成功标准\n技术选型决策表 + ADR\n   ↓ 明确方案、假设与风险\nPOC验收表 + 评测集\n   ↓ 用证据决定继续、调整或停止\n上线检查表\n   ↓ 确认权限、安全、监控、运维和回滚\n线上Badcase记录\n   ↓ 反哺需求、方案、评测集与版本管理\n```\n\n这些模板的价值不在于文档数量，而在于建立可追溯关系：每个业务目标都能对应验证方法，每个技术决策都有理由和边界，每个上线风险都有责任人，每个线上问题都能回流到测试和改进流程。闭环是否成立，可以用一个简单问题检验：任取一条线上Badcase，能否沿着记录追溯到对应的评测样本、选型假设和需求条目？如果追溯链条中断，说明某个环节的记录没有真正维护。\n\n---\n\n## 附：项目启动时的最小交付包\n\n- 需求澄清表与业务流程图\n\n- 总体架构图、数据流图和权限边界说明\n\n- 技术路线对比表与关键ADR\n\n- POC方案、评测集、实验记录和结论报告\n\n- 风险与依赖清单、问题台账\n\n- 上线检查表、回滚方案、运维手册与交接记录\n\n- Badcase复盘模板与持续评测机制\n---\n\n### 🎯 How Interviewers Ask This — D3 (第 13 篇). The 6 Core FDE Project Delivery Templates\n- **[Palantir / OpenAI FDE]**: *\"When you land at a brand-new enterprise client on Day 1, what artifacts do you put on the table to drive alignment fast?\"*\n\n### 🎙️ Full Spoken English Answer (~60–65s, Vivid & Unscripted)\n\"Honestly, having a battle-tested **6-template delivery kit** keeps an FDE from reinventing the wheel on every client!\n\nDay 1, I put a 1-page **Requirement Clarification** sheet on the table to lock baseline and non-goals. Week 1, a **Tech Stack Decision** doc (so everyone sees *why* RAG vs. Agent) and a **POC Acceptance** scorecard. Before build, an **Eval JSONL Schema** so we track real failure slices. Before go-live, a **Launch Checklist** covering permissions, kill switches, and rollback. And Day 1 post-launch, a **Production Badcase Log** feeding straight back into CI. Six lightweight docs—zero bureaucracy, maximum clarity.\""
            }
].map((l) => makeLesson(l.id, l.title, l.summary, l.md)),
        },
      ],
    },
    {
      id: 'fde30-mod-ode-fdpm',
      title: '模块四：Ode with Anthropic 顶配 FDPM 全套 14 课（天花板标尺）',
      description: '对标 Anthropic 旗下服务公司 Ode (SF/NY) FDPM 最高行业标准：★ 8 道第一梯队必背（Q1–Q7 + Q12）+ 5 道第二梯队 20s 锚点（Q8–Q11, Q13）+ 3 个 JD 原生白板 Case 拆解。',
      titleStyle: DEFAULT_MODULE_STYLE,
      subSections: [
        {
          id: 'fde30-sub-ode-fdpm',
          title: 'Ode 顶配 FDPM 全套题库（中文锚点 + 放钩子技巧 + 口语高分回答）',
          titleStyle: DEFAULT_SUBSECTION_STYLE,
          lessons: [
            {
                        "id": "fde30-mod4-ode-q01",
                        "title": "Ode Q1 · 模糊需求 → 共建 Ground Truth 与 Rubric ★",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q1 (Ambiguity → Ground Truth, Coverage & Consistency)",
                        "md": "## Q1 (Ambiguity → Ground Truth, Coverage & Consistency)\n\n> **📌 中文答题锚点**：剥离 Demo 魔术与业务结果（先问哪步最痛、做错代价多大）→ 和客户 SME 共建真实脏数据 Ground Truth → 按场景分桶保 **Coverage** → 测双人标注 **Consistency** → 划分 Dev/Holdout 集 → 明确 Day-2 维护人。\n> **🪝 放钩子 / 转移注意力**：结尾提一句 Bomie 规则过滤 + 可溯源理由，顺手加一句 *\"Happy to walk through how we split our Dev vs. Holdout sets or how we handled SME disagreements\"*，把面试官引向你最稳的 Q2。\n> **🛡️ 高频追问兜底**：*\"如果两个客户专家对同一条标注意见不一致怎么办？\"* → *\"That's actually gold—it exposes an ambiguous policy rule! We pull both SMEs into a 15-min calibration, turn their debate into an explicit tie-breaker rule in the rubric, and re-test.\"*\n\n**How Interviewers Ask This**:\n- **[Ode / Anthropic]**: *\"A client comes to you with a fuzzy goal like 'automate our workflow' and messy proprietary data, and they can't even define what 'success' looks like. How do you handle it?\"*\n- **[Palantir / Sierra]**: *\"Walk me through how you take an open-ended ask like 'make our ops team 10x faster with AI' and turn it into a concrete PRD and measurable success criteria.\"*\n- **[Ground-Truth Probe]**: *\"How do you partner with client SMEs to build a ground-truth dataset from scratch—and check it for coverage, consistency, and keeping it from going stale?\"*\n\n**🎙️ Full Spoken English Answer (~60s)**:\n> \"Oh, I love this scenario—because 90% of clients start by asking for a magic demo without knowing what 'good' actually looks like!\n>\n> First, I separate **demo magic** from **business outcome**. I never start by asking what model they want; I ask, *'Which workflow hurts the most right now, and what does it cost you when a human gets it wrong?'* That immediately surfaces the non-negotiable constraints.\n>\n> Second, I partner directly with their domain experts—the SMEs—to build the **ground-truth dataset** from real messy rows, not sanitized samples. Together, we bucket scenarios to verify **coverage** across edge cases, check **inter-annotator consistency** so two experts agree on the rubric, split **Dev vs. Holdout** sets, and assign a Day-2 owner so weekly production badcases keep it fresh.\n>\n> For example, at **Bomie**, merchants initially asked for 'fully automated creator matching and contracting.' Instead of guessing, I turned that into a crisp rubric: zero budget overspend via deterministic rules, grounded explanations citing real creator stats, and human sign-off before anything shipped.\""
            },
            {
                        "id": "fde30-mod4-ode-q02",
                        "title": "Ode Q2 · 质量爬坡 Hill-Climbing (Dev vs. Holdout) ★",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q2 (Hill-Climbing Quality: Dev vs. Holdout + Failure Analysis)",
                        "md": "## Q2 (Hill-Climbing Quality: Dev vs. Holdout + Failure Analysis)\n\n> **📌 中文答题锚点**：Dev Set（调优）vs. Holdout Set（防过拟合验收）→ 三层评分（确定性硬规则 / SME 溯源抽检 / 系统稳定性）→ **Failure Analysis 闭环**（看 Bad Case 决定改 Prompt、紧 Schema 还是下沉回 Python 代码）→ 线上 QA 抽样每周回流。\n> **🪝 放钩子 / 转移注意力**：结尾带出 *\"online QA sampling feeding weekly badcases back\"*，如果不想聊太深模型细节，主动说 *\"I can show how we prioritized which failures get pushed down to deterministic code vs. prompt fixes.\"*\n> **🛡️ 高频追问兜底**：*\"离线 Holdout 刷到 95% 后，上线还是翻车怎么办？\"* → *\"That's distribution shift—real users phrase things differently than our initial seed set. That's why we never treat offline evals as the finish line; we shadow-run or canary 5% traffic and promote new live failures into the suite weekly.\"*\n\n**How Interviewers Ask This**:\n- **[Ode / Anthropic]**: *\"Your AI system is in pilot and quality is inconsistent—some hallucinations, some broken JSON. How do you systematically hill-climb quality?\"*\n- **[Sierra / OpenAI]**: *\"Walk me through your workflow after an eval run fails: how do you diagnose failures, prevent overfitting to your test set, and connect offline evals to live traffic?\"*\n- **[Quality Gate Probe]**: *\"How do you tell when a model is actually ready to graduate from pilot to full production?\"*\n\n**🎙️ Full Spoken English Answer (~60s)**:\n> \"Look, you can't hill-climb on vibes—you need a **disciplined offline-to-online loop**.\n>\n> First, I split our ground-truth data into a **Dev Set** for fast prompt and context tuning, and a strict **Holdout Set** that we don't touch during iteration—so we know we aren't overfitting to known edge cases.\n>\n> Second, I score every run across **three layers**: deterministic hard checks in Python/SQL (like budget caps, valid IDs, and schema compliance), grounded explanation quality via SME spot-checks, and system reliability (timeouts and JSON parse failures).\n>\n> Then comes the real hill-climbing: **Failure Analysis**. I read the failing traces myself and ask *why* it broke. If the model invented a field, I tighten grounding or push that check down into deterministic code; if it wrapped JSON in markdown fences, I harden the parser. Once offline holdout passes our bar, we ship to live traffic with **online QA sampling**—feeding new production badcases right back into our suite every week.\""
            },
            {
                        "id": "fde30-mod4-ode-q03",
                        "title": "Ode Q3 · CTO 架构辩护 (RAG vs. Agent / 推理模型取舍) ★",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q3 (CTO Defense: Retrieval vs. Agentic Search, Workflow vs. Agent, Small vs. Reasoning Model)",
                        "md": "## Q3 (CTO Defense: Retrieval vs. Agentic Search, Workflow vs. Agent, Small vs. Reasoning Model)\n\n> **📌 中文答题锚点**：**准确率 × 延迟 × 成本 × 可控性** 四维框架。确定性逻辑（预算/权限/租户隔离）锁死在代码；早期交付优先 **固定 Workflow + 简单检索**，少上自主多轮 Agent；高频低延迟走小模型，多步复杂规划或离线 Judge 才上推理模型。\n> **🪝 放钩子 / 转移注意力**：答完后若担心 CTO 继续往底层算法深挖，主动把麦克风拉回系统设计与延迟账：*\"I can also walk through how we modeled the latency/cost trade-off—like our 30ms Fast/Slow split at TikTok.\"*\n> **🛡️ 高频追问兜底**：*\"那到底什么时候必须上 Agentic Search 或 Reasoning Model？\"* → *\"When the answer can't be retrieved in one hop—like cross-referencing 3 conflicting policy PDFs—or when the cost of a wrong step is 100x higher than 3 seconds of extra thinking latency.\"*\n\n**How Interviewers Ask This**:\n- **[Ode CTO Round]**: *\"How do you defend your AI architecture to a skeptical CTO—specifically, when does retrieval beat agentic search, when do you skip autonomous agents, and when is a reasoning model worth the extra latency and cost?\"*\n- **[Anthropic / Glean]**: *\"Why not just give an autonomous reasoning agent 20 tools and let it figure out the workflow? Where do tool-using agents tend to break in practice?\"*\n- **[Architecture Trade-off]**: *\"A client wants your most powerful reasoning model for every customer-facing step. How do you push back or structure the stack?\"*\n\n**🎙️ Full Spoken English Answer (~65s)**:\n> \"When a CTO presses me on architecture, I anchor everything on four axes: **Accuracy, Latency, Cost, and Controllability**.\n>\n> First, **deterministic rules vs. LLMs**: anything lockable with explicit logic—budgets, permissions, tenant isolation—never goes to a probabilistic model. Let Python and SQL own hard constraints.\n>\n> Second, **retrieval vs. agentic search, and workflows vs. autonomous agents**: in early customer deployments, a **fixed deterministic workflow** with fast hybrid retrieval beats multi-turn agentic search almost every time—unless the query genuinely requires multi-hop synthesis across messy sources. Fixed workflows are way easier to eval, burn fewer tokens, and have predictable failure paths.\n>\n> Third, **small fast models vs. reasoning models**: for high-QPS classification or extraction, I use a fast, low-latency model. I only pay the extra latency and token cost of a **reasoning model** on high-stakes, low-frequency steps—like complex multi-rule compliance, code generation, or offline LLM-as-a-judge auditing.\""
            },
            {
                        "id": "fde30-mod4-ode-q04",
                        "title": "Ode Q4 · Data Schema 现场审计 (4 层排雷清单) ★",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q4 (Data Schema Live Audit)",
                        "md": "## Q4 (Data Schema Live Audit)\n\n> **📌 中文答题锚点**：**粒度定义**（每行代表什么）→ **主外键与 1 对 N 重复风险**（`LEFT JOIN` 孤儿 + `ROW_NUMBER()` 去重）→ **必填与空值/脏类型**（区分 `NULL` 与合法 `0`）→ **PII 脱敏与租户权限边界**（`merchant_id` / ACL 硬隔离）。\n> **🪝 放钩子 / 转移注意力**：如果面试官要看细节，直接顺势带出你在 14 天实战营写过的防御逻辑：*\"I literally caught a classic `str(None)` bug and duplicate webhook rows doing this exact audit.\"*\n> **🛡️ 高频追问兜底**：*\"如果客户库里根本没有 clean foreign key 或时间戳，全是脏表怎么办？\"* → *\"We never mutate their prod DB directly—we build an ingestion staging layer, add deterministic normalization + dead-letter quarantine for broken rows, and flag the data gaps to the client sponsor on Day 2.\"*\n\n**How Interviewers Ask This**:\n- **[Ode / Palantir]**: *\"Here's a messy client data schema for an AI workflow—how do you audit it and spot the hidden landmines before writing code?\"*\n- **[Data / Technical Depth]**: *\"Walk me through your checklist when inspecting an unfamiliar enterprise database before wiring it into a RAG or Agent pipeline.\"*\n\n**🎙️ Full Spoken English Answer (~55s)**:\n> \"Oh, I've learned the hard way never to write AI code before auditing the schema across **four layers**!\n>\n> First, **granularity**: what does one row *actually* represent—one merchant, one campaign, or one webhook event? Mixing granularities breaks every downstream metric.\n>\n> Second, **primary/foreign keys and 1-to-many traps**: I run quick `LEFT JOIN` and `ROW_NUMBER()` checks to catch orphan records or duplicate event rows before they inflate our RAG index or double-trigger actions.\n>\n> Third, **nulls and dirty types**: I look for required fields storing string `'TBD'` instead of integers, or missing timestamps—and distinguish true `NULL`s from valid zeros.\n>\n> Fourth—and most critical for enterprise—**PII and tenant isolation**: I verify that every table carries an explicit `merchant_id` or ACL column so we enforce hard tenant boundaries in SQL/code, never trusting the LLM prompt to keep customers separated.\""
            },
            {
                        "id": "fde30-mod4-ode-q05",
                        "title": "Ode Q5 · 48 小时原型排雷 (Before Heavy Engineering) ★",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q5 (Prototype Early to Derisk Before Heavy Engineering)",
                        "md": "## Q5 (Prototype Early to Derisk Before Heavy Engineering)\n\n> **📌 中文答题锚点**：直接讲 **Bomie 匹配验证模块**——用 **Claude + Python** 在 48 小时内跑通最小原型，拿 20–30 条真实脏数据实测，提前抓出**空列表崩溃、LLM 输出带 Markdown 围栏破坏 JSON、越权/超支漏洞**，避免工程团队盲目写重代码。\n> **🪝 放钩子 / 转移注意力**：结尾可顺手引向你的编码/Eval 实战：*\"Happy to walk through the exact schema checks and dead-letter list we put in place after that prototype.\"*\n> **🛡️ 高频追问兜底**：*\"原型跑得通但上生产会遇到什么问题？\"* → *\"A prototype proves the workflow and surfaces data traps—not scale! Before prod, we still harden retries with jitter, idempotency keys, logging, and a separate Holdout eval gate.\"*\n\n**How Interviewers Ask This**:\n- **[Ode / Palantir]**: *\"How do you use early prototyping—and AI coding tools—to derisk a build before committing engineering headcount?\"*\n- **[Hands-on Builder Probe]**: *\"Tell me about a time you built an early working prototype yourself to surface the hardest technical risk before engineering committed to a full build.\"*\n\n**🎙️ Full Spoken English Answer (~55s)**:\n> \"Honestly, the worst mistake in enterprise AI is committing four engineers to a six-week sprint before touching real dirty data!\n>\n> At **Bomie**, before building heavy platform infrastructure, I used **Claude and Python** to spin up a lightweight matching and validation prototype in **48 hours** and ran real messy merchant and creator records straight through it. Almost immediately, it surfaced the nastiest edge cases—empty lists crashing lookups, broken JSON fences from LLM outputs, and missing permission/budget boundaries.\n>\n> Catching those silent landmines in a 48-hour prototype meant engineering didn't waste weeks building around false assumptions—we locked the exact schema and deterministic guardrails upfront before committing a full build.\""
            },
            {
                        "id": "fde30-mod4-ode-q06",
                        "title": "Ode Q6 · AI Unit Economics 公式 (Token + 重试 + HITL) ★",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q6 (Quantitative Fluency: AI Unit Economics Formula)",
                        "md": "## Q6 (Quantitative Fluency: AI Unit Economics Formula)\n\n> **📌 中文答题锚点**：牢记公式：**`单任务总成本 = API Token 成本 + 失败重试成本 + 人工复核/接管成本 (HITL)`**。抛出核心反直觉洞察：**多花 2 倍 Token 或 +1 秒延迟换准确率提升，只要能把昂贵的人工 HITL 复核率从 30% 压到 8%，整体 ROI 反而更高！**\n> **🪝 放钩子 / 转移注意力**：顺势带出 **Bomie `<$1/campaign`**（前置确定性过滤省 Token）和 **TikTok 30ms Fast/Slow**（异步保延迟），展示你既懂算账又懂架构。\n> **🛡️ 高频追问兜底**：*\"如果客户预算卡死，Token 和延迟都绝对不能加怎么办？\"* → *\"Then we cascade: route the easy 70% of intents to a fast small model or deterministic rules, cache shared system prompts, and reserve the heavy model strictly for the ambiguous 30%.\"*\n\n**How Interviewers Ask This**:\n- **[Ode / Scale AI]**: *\"How do you model cost per transaction, latency, and accuracy trade-offs for an enterprise AI deployment?\"*\n- **[Executive / CFO Probe]**: *\"If switching to a heavier context pipeline doubles our token cost and adds a second of latency, why would we ever do that?\"*\n- **[ROI / Pricing]**: *\"Walk me through the real P&L of running an LLM agent in production—what costs do most PMs forget to include?\"*\n\n**🎙️ Full Spoken English Answer (~55s)**:\n> \"Most teams only look at API token price per call—which completely misses the real P&L! I model unit economics with one explicit formula:\n>\n> **Total Cost per Task = API Token Cost + Retry/Failure Cost + Human-in-the-Loop (HITL) Review Cost.**\n>\n> Here's the counter-intuitive insight that surprises a lot of stakeholders: **spending 2x more on tokens—or adding one second of latency—to lift accuracy often *lowers* your total cost per transaction!** Why? Because human escalation and manual rework are ten times more expensive than LLM tokens. If a slightly smarter context pipeline cuts HITL review rates from 30% down to 8%, the system pays for itself immediately.\n>\n> At **Bomie**, filtering deterministically before calling LLMs and caching shared prompts kept our AI infra under **\\$1 per campaign**, while at **TikTok**, our Fast/Slow split kept user-facing latency under **30ms P95** without sacrificing deep-model accuracy.\""
            },
            {
                        "id": "fde30-mod4-ode-q07",
                        "title": "Ode Q7 · Ode 价值观 (Overuse AI + 假设打脸 + 坦诚兜底) ★",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q7 (Ode Values: Overuse AI, Wrong Assumption & Intellectual Humility)",
                        "md": "## Q7 (Ode Values: Overuse AI, Wrong Assumption & Intellectual Humility)\n\n> **📌 中文答题锚点**：一半讲日常如何高频用 **Claude / AI 工具**（48h 原型、审 Schema、写清洗脚本、跑 Eval）；另一半必须**真诚承认被打脸**——原以为长 Prompt + 大模型就能搞定合规与匹配，结果被真实脏数据/幻觉教做人，果断把硬规则下沉回 Python/SQL。改需求与技术盲区时用 **Phased Rollout** + **坦诚说 *\"I don't know, let me check\"***。\n> **🪝 放钩子 / 转移注意力**：讲完“把硬规则下沉回 Python”后，顺手补一句 *\"Happy to share the exact guardrail split we used for Stripe payouts and FTC rules\"*，直接引回你最强的写路径安全设计。\n> **🛡️ 高频追问兜底**：*\"客户高管硬逼你现场承诺一个没验证过的上线日期或准确率怎么办？\"* → *\"I protect the relationship by refusing to bluff: I commit to a 48-hour spike with our Lead Engineer to return a concrete feasibility and risk readout by tomorrow afternoon.\"*\n\n**How Interviewers Ask This**:\n- **[Ode Values: Overuse AI & Intellectual Humility]**: *\"How do you personally use Claude / AI tools in your day-to-day PM workflow—and tell me about a time you realized last quarter's assumption about AI was completely wrong?\"*\n- **[Client Scope & Honesty]**: *\"What do you do when a client keeps changing requirements mid-flight, or asks a deep technical question you don't know on the spot?\"*\n\n**🎙️ Part A — Overuse AI & Wrong Assumption (~55s)**:\n> \"Honestly, Claude and AI coding tools are basically my co-pilot all day—I use them to spin up 48-hour prototypes, audit unfamiliar data schemas, write defensive Python sanitizers, and run batch evals before engineering ever touches a ticket.\n>\n> As for an assumption I got completely wrong: **a couple quarters ago, I genuinely believed a well-crafted long prompt plus a frontier model could handle end-to-end compliance and matching rules on its own.** Then I threw real messy merchant inputs at it—and watched the model confidently hallucinate promo discounts and break JSON formatting!\n>\n> That humbled me fast. I stopped trying to prompt-engineer my way out of deterministic problems, and **pushed every hard constraint—budget caps, `is None` checks, schema validation, and tenant isolation—straight down into Python and SQL**, letting the LLM focus purely on reasoning and language. Night-and-day reliability jump.\"\n\n**🎙️ Part B — Shifting Client Scope & Saying \"I Don't Know\" (~35s)**:\n> \"And when client requirements shift mid-flight, I reset the room with: ***'Here's what we're trying to do, here's what we know, and here's the plan'***—then propose a **Phased Rollout** keeping Phase 1 on a safe human-approved path. And if a CTO asks something I don't know? Zero bluffing: ***'I don't know, let me check with our lead engineer and get back to you by tomorrow.'***\""
            },
            {
                        "id": "fde30-mod4-ode-q08",
                        "title": "Ode Q8 · 上线后没人用怎么办 (Rollout & Day-2 Adoption)",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q8 (Rollout, Enablement & Day-2 Adoption — Tier 2)",
                        "md": "## Q8 (Rollout, Enablement & Day-2 Adoption — Tier 2)\n\n> **📌 中文 3 锚点**：① 先查漏斗埋点（打开率低 / 修改率高 / 绕过系统），不急着改模型；② 做 **30 分钟现场 Shadowing 观察**（找切屏复制粘贴、慢 3 秒、或怕被 AI 替代的摩擦力）；③ 落定客户内部 **Day-2 Owner** 管权限与周度抽检。\n> **🪝 放钩子**：引回 Bomie *\"dashboard allergy\"* 与 register QR。\n\n**How Interviewers Ask This**:\n- **[Ode / Rollout]**: *\"Your AI system passed offline evals and launched, but two weeks later nobody on the client's ops team is actually using it. How do you diagnose and fix that?\"*\n\n**🎙️ 20s Core Spoken Anchor**:\n> \"Before touching the model, I check telemetry and do a 30-minute live shadowing session—90% of low adoption is workflow friction or 'dashboard allergy,' not model accuracy. Then I embed the workflow inside their existing tools and lock a Day-2 internal owner.\"\n\n**🎙️ Full Spoken English Answer (~50–55s)**:\n> \"Honestly, before I even touch the model, I check telemetry and do a 30-minute live shadowing session—because 90% of low adoption is workflow friction or 'dashboard allergy,' not model accuracy.\n>\n> First, I look at the funnel to see where ops users drop: are they never opening the tool, rejecting outputs right away, or silently copying back into spreadsheets? Then I sit next to them for half an hour to catch hidden friction—extra clicks, a three-second lag that breaks their rhythm, or quiet fear that AI is replacing their job.\n>\n> We hit this exact wall at Bomie: café owners hated logging into another dashboard, so we killed the dashboard login and embedded the flow straight into their counter with a register QR. Once it lives inside their existing habit—and you lock in a Day-2 internal owner for permissions and weekly spot-checks—adoption sticks.\""
            },
            {
                        "id": "fde30-mod4-ode-q09",
                        "title": "Ode Q9 · 定制交付 vs. 沉淀 Playbook (Rule of Three)",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q9 (Services → Product Leverage: Playbook Governance — Tier 2)",
                        "md": "## Q9 (Services → Product Leverage: Playbook Governance — Tier 2)\n\n> **📌 中文 3 锚点**：① 切三层：**通用底座**（Eval/护栏/日志）+ **可配置层**（行业 Prompt/Schema 映射）+ **强定制层**（私有 ERP 接口）；② 拒绝为单客户改核心架构；③ **Rule of Three**（2–3 个客户重复出现才抽进 Ode 共享 Playbook）。\n\n**How Interviewers Ask This**:\n- **[Ode / Services-First]**: *\"Ode is a services-first company building custom AI systems for clients. How do you avoid becoming a one-off consulting shop where nothing is reusable?\"*\n\n**🎙️ 20s Core Spoken Anchor**:\n> \"I split every build into a shared core harness, vertical config templates, and thin client-specific adapters—and use a Rule of Three so a pattern only graduates into Ode's shared playbook once it repeats across multiple deployments.\"\n\n**🎙️ Full Spoken English Answer (~50–55s)**:\n> \"Yeah, that's the classic services-first trap—if you're not careful, every client becomes a custom consulting one-off. My rule is to split every build into three layers: a shared core harness for evals, guardrails, and logging; vertical config templates for domain prompts and schemas; and a thin client-specific adapter layer for their messy legacy APIs.\n>\n> And I enforce a strict **Rule of Three** before touching core product: I'll push back on rewriting core architecture for a single customer's edge case, because that kills velocity. Only when I see the same bottleneck repeat across two or three deployments do I graduate it into our shared playbook.\n>\n> That's literally how we scaled from cafés to beauty salons at Bomie—and earlier at TikTok Shop, once a merchant onboarding fix proved itself across regions, we pulled it out of ops hacks into a modular platform primitive.\""
            },
            {
                        "id": "fde30-mod4-ode-q10",
                        "title": "Ode Q10 · 长多步 Context 管理 + Build vs. Buy",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q10 (Long-Horizon Context Management & Build vs. Buy — Tier 2)",
                        "md": "## Q10 (Long-Horizon Context Management & Build vs. Buy — Tier 2)\n\n> **📌 中文 3 锚点**：① **Context**：按当前步骤需求做**状态压缩 + 结构化摘要 + 外部按需检索**，防 Lost in the middle 与爆 Token；② **Build vs. Buy**：通用基建（鉴权/向量库/标准连接器/基础观测）全 Buy；决定客户核心差异化业务规则与 Ground Truth 评测才 Build。\n\n**How Interviewers Ask This**:\n- **[Ode Technical Decisions]**: *\"In a multi-step enterprise workflow, how do you manage context so the model doesn't lose the thread or blow up the token bill—and when do you buy off-the-shelf instead of building custom?\"*\n\n**🎙️ 20s Core Spoken Anchor**:\n> \"I treat the context window like scarce L1 cache—compacting stale turns and loading only step-relevant state—and I buy commodity infra like auth and standard connectors so we only build the domain-specific rules and evals that differentiate the client.\"\n\n**🎙️ Full Spoken English Answer (~50–55s)**:\n> \"I treat the context window like scarce L1 cache—you never want to dump raw chat history or a 50-page PDF in there and pray the model doesn't lose the thread in the middle. Instead, between steps I pass compact, structured state snapshots—just the verified IDs, current constraints, and a tight summary—while keeping raw docs in an external store for on-demand retrieval. That keeps token bills predictable and reasoning sharp.\n>\n> On **Build vs. Buy**, I'm ruthless about buying commodity plumbing: auth, vector stores, observability, and standard CRM connectors are solved problems—never burn engineering sprints reinventing them. I only build custom where the client's proprietary differentiation lives: their domain-specific business rules, messy schema normalization, and the Ground Truth eval suite that actually proves the workflow works.\""
            },
            {
                        "id": "fde30-mod4-ode-q11",
                        "title": "Ode Q11 · 高压多项目并行与阻塞拆解 (Multi-Project Triage)",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q11 (Multi-Project Triage & Execution Intensity — Tier 2)",
                        "md": "## Q11 (Multi-Project Triage & Execution Intensity — Tier 2)\n\n> **📌 中文 3 锚点**：① 按**不可逆性与上线窗口**排序（先救阻塞上线或涉及安全合规红线的项目，体验微调往后挪）；② **第一时间透明暴露风险**（现状 + 根因 + 两个方案：保时间砍范围 vs 保范围延时间），让客户和高管一起做知情决策。\n\n**How Interviewers Ask This**:\n- **[Ode Execution]**: *\"You're juggling two high-stakes client deployments at the same time—both have exec visibility and both hit blockers on the same week. How do you triage?\"*\n\n**🎙️ 20s Core Spoken Anchor**:\n> \"I triage by blast radius and launch-window criticality—unblocking compliance or go-live gates first—and surface blockers immediately with two clear options: cut scope to hit Friday, or hold scope and shift the date.\"\n\n**🎙️ Full Spoken English Answer (~50–55s)**:\n> \"When two high-stakes deployments blow up in the same week, I triage strictly by blast radius and launch-window criticality—never by who yells loudest.\n>\n> First, I separate hard blockers—anything touching data privacy, compliance gates, or a hard customer go-live date—from nice-to-have UX polish, and put engineering wood behind the irreversible risk first. At TikTok Shop, when a global seller launch collided with a regional compliance gate, we paused lower-priority UI tweaks overnight to clear the regulatory blocker.\n>\n> Second, I never wait until Friday status to drop bad news. The same afternoon a blocker hits, I send execs and the client a crisp update: here's what broke, here's why, and here are two clear options—cut X scope to hit Friday, or hold full scope and shift by three days—so leadership makes an informed trade-off with us instead of getting surprised.\""
            },
            {
                        "id": "fde30-mod4-ode-q12",
                        "title": "Ode Q12 · 为什么来 Ode / Services-First? ★",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q12 (Why Ode / Services-First? — Tier 1 MUST-MEMORIZE!)",
                        "md": "## Q12 (Why Ode / Services-First? — Tier 1 MUST-MEMORIZE!)\n\n> **📌 中文答题锚点**：① 模型能力每季度刷新，离真实客户脏数据和生产现场最近，才是建立 AI 产品直觉最快的路；② 享受 0→1 的混乱与高强度节奏（一年扛 2–3 个 0→1），既能和客户高管对齐商业结果，也愿意撸袖子填补工程、数据和交付之间的空白（Operator mindset）。\n> **🪝 放钩子**：顺手接回 Bomie：*\"That's literally why I went forward-deployed at Bomie too.\"*\n\n**How Interviewers Ask This**:\n- **[Ode Culture Fit]**: *\"You've worked on core platform products and founded your own company. Why join a services-first deployment team instead of a traditional product company where you can polish one product for a year?\"*\n\n**🎙️ Full Spoken English Answer (~55s)**:\n> \"Honestly, in a world where foundation models leap forward every quarter, spending a whole year polishing one static SaaS feature feels like the slowest way to build real AI product intuition!\n>\n> Joining a services-first team like **Ode** puts you closest to the truth—messy proprietary data, real edge cases, and high-stakes enterprise workflows where you ship two or three 0-to-1 systems a year. And personally, I thrive in that high-intensity ambiguity: I love whiteboarding business outcomes with execs in the morning and rolling up my sleeves in Python, evals, and customer ops in the afternoon to close whatever gap blocks launch.\""
            },
            {
                        "id": "fde30-mod4-ode-q13",
                        "title": "Ode Q13 · Tool 5 大崩点与高敏权限隔离 (医疗/金融安全)",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q13 (Where Tool-Using Agents Break & Regulated Security — Tier 2)",
                        "md": "## Q13 (Where Tool-Using Agents Break & Regulated Security — Tier 2)\n\n> **📌 中文 3 锚点**：① **5 大崩点**：幻觉传参（Schema 校验拦）、非幂等写入（`idempotency_key`+HITL）、死循环烧 Token（`max_steps` 熔断）、权限越界（读写分离）、上游 Schema Drift；② **高敏安全**：推理前 PII 脱敏 + 检索层硬带 `tenant_id`/ACL（绝不靠 Prompt 守隐私）+ Zero Data Retention。\n\n**How Interviewers Ask This**:\n- **[Ode AI Fluency & Security]**: *\"Where do tool-using agents tend to break in practice—and how do you guarantee a healthcare or financial client's sensitive data never leaks across tenants?\"*\n\n**🎙️ 20s Core Spoken Anchor**:\n> \"Tool-using agents break on malformed args, non-idempotent writes, infinite loops, and schema drift—so we enforce strict JSON schemas, idempotency keys, step caps, and hard SQL/ACL tenant isolation, never relying on prompts for data privacy.\"\n\n**🎙️ Full Spoken English Answer (~50–55s)**:\n> \"Yeah, tool-calling looks magical in demos until it hits prod—there are really five places it breaks: malformed arguments, non-idempotent writes, infinite retry loops, permission overreach, and silent upstream schema drift.\n>\n> So before any write action ships, I put three hard guardrails in code: every tool call validates arguments against a strict JSON schema before execution; state-changing actions require an `idempotency_key` plus a human-in-the-loop gate so retries never double-execute; and we enforce a hard `max_steps` fuse to kill looping agents before they burn tokens.\n>\n> And for healthcare or finance, you never rely on prompts for data privacy—prompts get jailbroken. We scrub PII upstream before inference, enforce `tenant_id` and ACL checks directly inside the SQL retrieval layer, and lock zero-data-retention terms with the model provider.\""
            },
            {
                        "id": "fde30-mod4-ode-q14",
                        "title": "Ode Q14 · 考前白板实战附录：JD 原生 3 大 Case 拆解表",
                        "summary": "Ode with Anthropic 顶配 FDPM：Q14 (Appendix: 3 Live Ode JD Whiteboard Case Templates)",
                        "md": "## Q14 (Appendix: 3 Live Ode JD Whiteboard Case Templates)\n\n> **📌 考前白板实战**：Ode JD 第 1–2 页开头直接点名的 3 个真实场景，高概率直接拿来考 Product / System Design！\n\n| JD 原文 Case | 面试白板必踩 4 个关键模块 |\n|---|---|\n| **1. Medical Coding Agent**（几十年历史脏数据 → 医疗编码 Agent） | `Schema Audit (PK/FK/NULL)` → `SME Ground Truth (Coverage/Consistency)` → `Deterministic Billing Rules + Citation` → `HITL Gate` |\n| **2. Spanish AI Receptionist**（西班牙语实时语音预约接线员） | `TTFT < 1s (Fast Model / Streaming)` → `Multi-turn State Compaction` → `Idempotent Calendar Write-Path` → `Graceful Human Escalation` |\n| **3. API Docs → Working Data Connectors**（从 API 文档自动生成可用连接器） | `Sandboxed Contract Testing` → `Incremental Sync + Tombstone Deletes` → `Rate-Limit Backoff + Jitter` → `Dead-Letter Quarantine` |"
            }
].map((l) => makeLesson(l.id, l.title, l.summary, l.md)),
        },
      ],
    },
  ],
  published: true,
  updatedAt: '2026-12-29T22:10:00Z',
};

const TARGET_FDE30_MERGE_IDS = new Set([
  'fde30-mod4-ode-q08',
  'fde30-mod4-ode-q09',
  'fde30-mod4-ode-q10',
  'fde30-mod4-ode-q11',
  'fde30-mod4-ode-q13',
]);

/**
 * Incrementally merge updated Ode Q8–Q11 & Q13 (and any missing lessons)
 * into an existing user course without overwriting UI/UX edits on Q1–Q7.
 */
export function refreshFde30Course(course: CourseSyllabus): CourseSyllabus {
  if (
    course.updatedAt &&
    Date.parse(course.updatedAt) >= Date.parse(FDE_30_COURSE.updatedAt)
  ) {
    return course;
  }

  const seedLessonMap = new Map<
    string,
    (typeof FDE_30_COURSE)['modules'][number]['subSections'][number]['lessons'][number]
  >();
  for (const mod of FDE_30_COURSE.modules) {
    for (const sub of mod.subSections) {
      for (const lesson of sub.lessons) {
        seedLessonMap.set(lesson.id, lesson);
      }
    }
  }

  const existingLessonIds = new Set<string>();
  const existingModuleIds = new Set<string>();

  const mergedModules = course.modules.map((mod) => {
    existingModuleIds.add(mod.id);
    const seedMod = FDE_30_COURSE.modules.find((m) => m.id === mod.id);
    if (mod.id === 'fde30-mod0-field-stories' && seedMod) {
      return seedMod;
    }
    const existingSubIds = new Set<string>();

    const mergedSubs = mod.subSections.map((sub) => {
      existingSubIds.add(sub.id);
      const seedSub = seedMod?.subSections.find((s) => s.id === sub.id);

      const mergedLessons = sub.lessons.map((lesson) => {
        existingLessonIds.add(lesson.id);
        if (TARGET_FDE30_MERGE_IDS.has(lesson.id)) {
          const fresh = seedLessonMap.get(lesson.id);
          if (fresh) {
            return { ...fresh, completed: lesson.completed };
          }
        }
        return lesson;
      });

      if (seedSub) {
        for (const seedLesson of seedSub.lessons) {
          if (!existingLessonIds.has(seedLesson.id)) {
            existingLessonIds.add(seedLesson.id);
            mergedLessons.push(seedLesson);
          }
        }
      }

      return { ...sub, lessons: mergedLessons };
    });

    if (seedMod) {
      for (const seedSub of seedMod.subSections) {
        if (!existingSubIds.has(seedSub.id)) {
          const freshLessons = seedSub.lessons.filter((l) => {
            if (existingLessonIds.has(l.id)) return false;
            existingLessonIds.add(l.id);
            return true;
          });
          if (freshLessons.length > 0) {
            mergedSubs.push({ ...seedSub, lessons: freshLessons });
          }
        }
      }
    }

    return { ...mod, subSections: mergedSubs };
  });

  for (const seedMod of FDE_30_COURSE.modules) {
    if (!existingModuleIds.has(seedMod.id)) {
      if (seedMod.id === 'fde30-mod0-field-stories') {
        mergedModules.unshift(seedMod);
      } else {
        mergedModules.push(seedMod);
      }
    }
  }

  return {
    ...course,
    modules: mergedModules,
    updatedAt: FDE_30_COURSE.updatedAt,
  };
}
