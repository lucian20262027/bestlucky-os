import { CourseModuleSection } from './types';

function esc(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inlineMd(text: string): string {
  return esc(text)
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
    if (line.startsWith('### ')) {
      out.push(
        `<h3 style="margin:16px 0 6px;font-size:15.5px;font-weight:700;color:#111118;">${inlineMd(line.slice(4))}</h3>`
      );
      i++;
      continue;
    }
    if (line.startsWith('## ')) {
      out.push(
        `<h2 style="margin:20px 0 8px;font-size:17px;font-weight:700;color:#111118;">${inlineMd(line.slice(3))}</h2>`
      );
      i++;
      continue;
    }
    if (line.trimStart().startsWith('> ')) {
      const content = line.trimStart().slice(2);
      out.push(
        `<blockquote style="margin:8px 0;padding:10px 14px;border-left:3px solid #6E32F5;background:#F8F6FF;border-radius:0 8px 8px 0;color:#1F2430;line-height:1.7;">${inlineMd(content)}</blockquote>`
      );
      i++;
      continue;
    }
    if (/^\s*(\d+\.|-)\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*(\d+\.|-)\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^\s*(\d+\.|-)\s+/, '');
        items.push(`<li style="margin:4px 0;">${inlineMd(itemText)}</li>`);
        i++;
      }
      out.push(
        `<ul style="margin:8px 0 12px 20px;padding:0;color:#1F2430;line-height:1.7;">${items.join('')}</ul>`
      );
      continue;
    }
    out.push(`<p style="margin:8px 0;color:#1F2430;line-height:1.7;">${inlineMd(line)}</p>`);
    i++;
  }

  return out.join('\n');
}

const MERGED_11_SCENARIOS_MD = `# 汉语版：11 种面试高情商临场话术（完整合集）

> **核心原则**：听起来真诚、松弛、不装懂、不背稿，在压力下依然有 L7 Principal 的掌控感。每轮最多用 1–2 次自然接话词，切忌每道题都套模板。

---

## 场景 1｜不懂装懂零瞎编（忘了具体数字 / 陌生领域 / 被指出盲区）
**中文心法**：初级候选人才会硬编；资深 Principal 坦然承认盲区，并用第一性原理现场推演。

- **记不清某个历史精确数字时**：
  > *"Honestly, I don't have the exact number for that cohort off the top of my head—I don't want to make one up. But here's how we scoped and measured it: [说明指标逻辑与量级]."*
- **遇到没接触过的技术栈、市场或业务域时**：
  > *"I haven't worked directly with [Tech/Domain X], so I won't pretend I have. But from first principles, I'd expect the main bottleneck to be [A] and [B]. Does that line up with how your team sees it?"*
- **面试官指出你没考虑到的真实盲区时**：
  > *"You know what—that's a blind spot I didn't account for. If we factor that in, I'd actually adjust Phase 1 like this..."*

---

## 场景 2｜被面试官质疑或挑战（"我不买账 / 不现实"）
**中文心法**：不卑不亢——先确认对方到底担心什么（研发成本 vs 业务蚕食），再用小流量/灰度证据顶住立场。

- **先确认质疑焦点，再反问对齐**：
  > *"That's a fair pushback. When you look at that risk, are you more worried about the engineering lift, or cannibalizing the existing funnel?"*
- **用小实验/可逆实证顶住立场（Have Backbone）**：
  > *"I totally see why that looks risky on paper. We saw the exact same skepticism at TikTok—so instead of betting the whole funnel, we ran a 5% smoke test with a hard kill switch. Here's what happened..."*
- **绝对不要说 "You're wrong"（改为）**：
  > *"I see it slightly differently based on [data/experience]..."*

---

## 场景 3｜说到一半被打断 / 突然被改约束（"如果没有工程资源呢？"）
**中文心法**：立刻顺滑接招，展示高可塑性（Coachable），不要死守原本背好的稿子。

- **顺滑切换到新约束**：
  > *"Ah, zero engineering headcount completely changes the math—let's pivot. If I can't write code, here's the no-code / ops lever I'd pull first..."*
- **5 秒快速收尾前一点再切过去**：
  > *"Got it—just to wrap that last point in five seconds, it came down to [X]. Now factoring in your new constraint of [Y]..."*

---

## 场景 4｜大脑空白 / 卡壳自救 / 边说边自我纠偏
**中文心法**：主动要 10 秒整理思路非常显沉稳；在话说到一半时自己发现漏洞并推翻重算，是极强的 Zero-Ego 信号。

- **优雅争取 10 秒思考时间**：
  > *"Let me take ten seconds to organize my thoughts so I don't ramble."* （说完后安静停顿 5–8 秒，看起来像高管在思考，不会显得慌乱）
- **说到一半自己发现假设有问题，主动纠偏**：
  > *"Actually, as I say that out loud, I realize that metric creates a bad incentive for sales. Let's tweak that assumption..."*

---

## 场景 5｜讲着讲着发现跑偏或太细了（Self-Rescue 主动拉回）
**中文心法**：在面试官打断你之前自己先踩刹车，拉回高层结论。

- **主动踩刹车切回主线**：
  > *"Let me pause myself—I'm getting into the weeds. Stepping back to the big picture, the core point is [X]."*

---

## 场景 6｜面试官语速太快 / 有口音没听清（Comprehension Shield）
**中文心法**：千万别猜着答！礼貌请对方复述一遍，既专业又避免答非所问。

- **专业复述请求**：
  > *"I'm sorry, could you say that again? I want to make sure I answer exactly what you're asking."*

---

## 场景 7｜遇到奇葩假设题 / 极端压力题（Weird Curveball）
**中文心法**：不要急着给唯一答案，先把两个核心假设大声边界化（Bound Assumptions），再按前 10 分钟最关键的 3 件事拆解。

- **先锁定假设边界再拆解**：
  > *"There are a few ways to interpret this—let me bound two assumptions first: [A] and [B]. In the first 10 minutes, I care about three things: containment, user communication, and root cause..."*

---

## 场景 8｜自然反应、句间过渡 & 避坑中式英语（Chinglish）
**中文心法**：用真人的口语停顿和好奇心，取代僵硬的翻译腔。

- **被问到犀利追问时（每轮最多 1–2 次）**：
  - *"Ooh, that's a sharp question—I'm glad you pushed on that."*
  - *"Honestly, that's the exact tension we spent a week arguing over."*
- **句间自然过渡**：
  - *"Going back to your point on [X]—..."* / *"One quick nuance there—..."* / *"And here's the funny part—..."*
- **讲完背景后主动把球抛给面试官选方向（Steering）**：
  - *"There are two layers here—the technical trade-off and the org alignment. Which one would you like me to zoom into?"*
- **避坑中式英语（Chinglish 替换表）**：
  - ❌ *"Oh I really fascinate with your question"* → ✅ *"Ooh, that's a sharp angle."*
  - ❌ *"Here I want to add one more point"* → ✅ *"One quick nuance there—"*
  - ❌ *"Your question raises me a deeper reflection"* → ✅ *"Talking through this makes me realize—"*
  - ❌ *"At the end of the answer I wanna ask you a question"* → ✅ *"I'm curious—do you see that on your team too?"*

---

## 场景 9｜开场前 30 秒寒暄破冰 & 定调（Warm Opener）
**中文心法**：不尬聊天气、不背简历表；用 1 句轻快真诚的开场拉近距离，顺势切入“一线问题解决者”状态。

- **开场寒暄接话（30 秒内切入正题）**：
  > *"Thanks for making the time today—I've been really looking forward to jamming on how your team ships [X]. Ready whenever you are!"*
- **被问 "How's your week going?"**：
  > *"Pretty energizing actually—I've been deep in prototyping a few AI workflows this week, so my brain is already in builder mode. How's your week treating you?"*

---

## 场景 10｜时间快不够了主动收尾与留白（Time-Boxed Wrap-Up）
**中文心法**：L7/Principal 必须自己看表；与其超时被强行打断，不如提前 15 秒给出 1 句 Debrief 金句并把时间还给下一题。

- **发现只剩最后几分钟、自己快讲长了**：
  > *"I'm mindful of our time—I'll stop there on the details. The headline takeaway is [1 句结果 + 护栏], and I'm happy to jump to your next question or go deeper if helpful."*
- **讲完 90 秒核心故事后的自然收口**：
  > *"I'll pause there so we don't eat all our time—happy to dig deeper into any piece of that."*

---

## 场景 11｜反问环节（Reverse Q&A）高情商收官
**中文心法**：别问百度就能搜到的空泛问题（"你们团队文化怎么样？"），要问**只有身处一线的人才会痛的真问题**，把结尾变成同频的 peer 探讨。

- **面 AI Lab / FDE / FDPM 团队必杀反问**：
  > *"I'm curious—when a pilot hits an edge case in production that offline evals didn't catch, where do you draw the line between writing a quick customer-specific patch versus holding for a reusable platform primitive?"*
- **面 Big Tech Principal / PM / Ops 团队必杀反问**：
  > *"Looking six months out, what's the single biggest incentive misalignment or bottleneck between Product, Ops, and Engineering that you're trying to untangle right now?"*
- **最后 10 秒优雅收尾**：
  > *"Really enjoyed jamming on these problems with you—thanks again for the thoughtful pushbacks today!"*`;

const CONVERSATIONAL_HOOKS_8_MD = `# High-EQ Interview Vibe & Curveball Playbook (10 Scenarios)

> **Goal**: Sound refreshing, genuine, zero-BS, easy to work with, and rock-solid under pressure.
> **Frequency Rule**: Pick **3–4 phrases** that fit your natural voice. Use reaction openers **max 1–2 times per 45-min round** on genuinely sharp follow-ups—never on every question.

---

## Scenario 1: The "I Don't Know" / Unfamiliar Domain Moment (Zero Bluffing)
*Junior PMs bluff; Senior/Staff PMs own the gap and reason from first principles.*

- **Forgot an exact historical metric**:
  > *"Honestly, I don't have the exact number for that cohort off the top of my head—I don't want to make one up. But here's how we scoped and measured it: [explain logic/scale]."*
- **Unfamiliar tech stack, market, or domain**:
  > *"I haven't worked directly with [Tech/Domain X], so I won't pretend I have. But from first principles, I'd expect the main bottleneck to be [A] and [B]. Does that line up with how your team sees it?"*
- **Interviewer points out a genuine blind spot**:
  > *"You know what—that's a blind spot I didn't account for. If we factor that in, I'd actually adjust Phase 1 like this..."*

---

## Scenario 2: Skeptical Pushback ("I don't buy that" / "Unrealistic")
*Collaborative defense: validate without caving, or stand your ground with evidence.*

- **Validation + diagnostic question back**:
  > *"That's a fair pushback. When you look at that risk, are you more worried about the engineering lift, or cannibalizing the existing funnel?"*
- **Standing your ground with evidence (Have Backbone)**:
  > *"I totally see why that looks risky on paper. We saw the exact same skepticism at TikTok—so instead of betting the whole funnel, we ran a 5% smoke test with a hard kill switch. Here's what happened..."*
- **Never say "You're wrong"** → Say:
  > *"I see it slightly differently based on [data/experience]..."*

---

## Scenario 3: Interrupted Mid-Sentence (New Constraint / Time Steering)
*Shows you're coachable and agile, not reciting a memorized script.*

- **Pivoting gracefully to a new constraint**:
  > *"Ah, zero engineering headcount completely changes the math—let's pivot. If I can't write code, here's the no-code / ops lever I'd pull first..."*
- **5-second wrap before shifting**:
  > *"Got it—just to wrap that last point in five seconds, it came down to [X]. Now factoring in your new constraint of [Y]..."*

---

## Scenario 4: Brain Freeze / Thinking Out Loud / Self-Correcting
*Self-correcting out loud is one of the strongest Staff PM signals—it proves zero ego.*

- **Buying 10 seconds cleanly**:
  > *"Let me take ten seconds to organize my thoughts so I don't ramble."* *(Then pause silently for 5–8 seconds—looks calm and executive.)*
- **Self-correcting mid-stream**:
  > *"Actually, as I say that out loud, I realize that metric creates a bad incentive for sales. Let's tweak that assumption..."*

---

## Scenario 5: Rambling / Realizing You Went Off Track (Self-Rescue)
- **Cutting yourself off cleanly**:
  > *"Let me pause myself—I'm getting into the weeds. Stepping back to the big picture, the core point is [X]."*

---

## Scenario 6: Didn't Catch Fast Speech (Comprehension Shield)
- **Professional clarification**:
  > *"I'm sorry, could you say that again? I want to make sure I answer exactly what you're asking."*

---

## Scenario 7: Weird Curveball / Extreme Hypothetical
- **Bound assumptions out loud before solving**:
  > *"There are a few ways to interpret this—let me bound two assumptions first: [A] and [B]. In the first 10 minutes, I care about three things: containment, user communication, and root cause..."*

---

## Scenario 8: Natural Reactions, Transitions & Peer Hooks
- **Sharp follow-up reaction (1–2x max per round)**:
  - *"Ooh, that's a sharp question—I'm glad you pushed on that."*
  - *"Honestly, that's the exact tension we spent a week arguing over."*
- **Mid-answer transitions**:
  - *"Going back to your point on [X]—..."*
  - *"Flipping that around for a second—..."*
  - *"One quick nuance there—..."* / *"And here's the funny part—..."*
- **Mid-story pause & steering**:
  - *"I'll pause there—does that setup make sense, or should I clarify anything before I jump into the fix?"*
  - *"There are two layers here—the technical trade-off and the org alignment. Which one would you like me to zoom into?"*
- **Closers & peer curiosity**:
  - *"Looking back, talking through it with you makes me realize how much earlier we should have caught that."*
  - *"I'm curious—is that a trade-off your team runs into a lot with [evals / enterprise clients] too?"*
  - *"I'll stop there so we don't eat all our time—happy to dig deeper into any piece of that."*

---

## Scenario 9: Executive Delivery & Trust-First Influence (Yue Zhao Playbook)

1. **Be Brief, Be Brilliant, Be Gone (收尾纪律)**:
   - **Be Brief**: Never start in the weeds.
   - **Be Brilliant**: Connect execution details directly to the company's broader strategic context (*connect the dots*).
   - **Be Gone**: Stop immediately after your \`Debrief One-Liner\` + \`Steering Hook\`. *"When in doubt, take a breath instead of elaborating. Once you've made your point, stop talking."*
2. **Lead with Conclusion, Then Caveats**:
   - ❌ *"If A and B hold and macro doesn't shift... we should hit target."* (Audience zones out halfway.)
   - ✅ *"We are on track to hit X. Here are the three dependencies we're actively managing..."*
3. **One-Point Filter (For "Why You?" / Pitching Yourself)**:
   - Never list 5 accomplishments. Ask first: *"What does this decision-maker need to believe, and what's the single most direct path to that belief?"*
4. **Breaking a Data Deadlock (XFN Conflict Follow-Up)**:
   - *"At senior levels, more data doesn't make the argument stronger—it dilutes clarity. If the other person doesn't trust me enough to trust the data, three more data points won't move them."*
   - **Move**: Lead with curiosity to uncover their **asymmetric context** (*"What constraint are you seeing from your vantage point that I might be missing?"*), route through a mutually trusted peer, or create a low-ego working forum.

---

## Scenario 10: Anti-Rabbit-Hole & Abstraction Control (Signal Over Noise)

*Rule of thumb: Map first (BLUF), coordinates second (Trade-off), magnifying glass only if asked (Steering).*

1. **Zoom-Out Rescue (When You Catch Yourself Going Too Deep)**:
   - *"Let me step back up to 30,000 feet for a second—the reason this detail mattered wasn't the tech itself, but the fact that it changed our rollout timeline."*
2. **The "So What" Filter (Trade-off Over Plumbing)**:
   - *"The detail that actually matters here isn't the [specific tech], but the trade-off decision behind it: I chose X over Y because..."*
   - *"I'll skip the model hyperparameters—they weren't the bottleneck; the real constraint was the user mental model."*
3. **SCQA Binary Tension (Replacing Flat Chronology)**:
   - *"So the crux of the problem we were staring at was this: [Option A] vs. [Option B]."*
   - *"At that moment, the only question that mattered was whether to shut down the rollout or keep a 15% blast radius and diagnose live."*
4. **Pre-Empting the Rabbit Hole**:
   - *"There's a deep rabbit hole around the data pipeline here—I'll skip the plumbing and focus on the outcome, unless you want to zoom in."*
   - *"I can go deep into the architecture if you'd like, but from a product perspective, the only thing that mattered was [the latency threshold]."*

---

## Phrases to Avoid (Chinglish / Stiff Traps)
- ❌ *"Oh I really fascinate with your question"* → ✅ *"Ooh, that's a sharp angle."*
- ❌ *"Here I want to add one more point"* → ✅ *"One quick nuance there—"*
- ❌ *"Your question raises me a deeper reflection"* → ✅ *"Talking through this makes me realize—"*
- ❌ *"At the end of the answer I wanna ask you a question"* → ✅ *"I'm curious—do you see that on your team too?"*`;

const APPENDIX_F_PLAYBOOK_MD = `# Appendix F｜L7 & FDE 叙事升级、新增场景 12–19 与口述节奏（Storytelling Playbook）

> **定位与前置铁律**：本节把沟通从“展示我知道什么”升级为“让对方确信我如何判断”。所有句子是口语抓手而非背诵段落；故事事实、数字、根因严格以各课程定稿正文为准；**单场面试同类话术最多使用 1–2 次**，避免模板堆砌。

---

## 一、Storytelling 专属技巧（适配 Principal / FDE / AI Lab）

### 技巧 1｜前置 Stakes 钩子（前 15 秒先抛两难代价）
普通 STAR 先铺背景很久才说风险；Principal 叙事先亮天平两端的代价，再讲发生了什么：
> *"This was a tricky tradeoff because if we moved too fast, we exposed users to unvetted risk; if we slowed down, we would miss the contractual launch window with our enterprise partner."*

### 技巧 2｜「我的权衡三角」固定叙事框架（FDE 万能）
讲任何 AI 安全 / 上线 / 护栏故事，主动亮出三维权衡（**Safety / Harm Risk × Business / Timeline × User Friction**）：
> *"I framed this around three competing constraints: safety guardrails, partner timeline, and end-user friction. My call was to accept modest UX friction here, because the safety downside was irreversible."*

### 技巧 3｜严格切分「我做的判断」vs「团队执行」（消灭一锅粥的 We）
L7 必须分清 **what I decided / what I negotiated / what the team executed**：
> *"I owned the risk call and set the stop conditions; the engineering team owned the implementation of the kill switch."*
> *"I didn't build the eval suite myself, but I defined what failure modes we needed to test for."*

### 技巧 4｜主动预埋 2 类可控追问钩子（Steering Hook 升级）
- **技术分层钩子**：
  > *"One nuance I didn't dive into is how we stratified our risk tiers for different customer segments."*
- **组织对齐钩子**：
  > *"The harder part wasn't the metric design—it was getting legal and product aligned on what counted as acceptable residual risk."*

### 技巧 5｜高管压缩框架：STAR+ / STAR-P / SOAR & 反直觉复盘
- **Context → Decision → Trade-off → Outcome**：用最短路径替代功能流水账（Feature Dumping）。
- **STAR+（重 Why）**：强制加入 *为什么选 A 而不是 B/C*，严守“I”主语。
- **STAR-P（Owner 原则收尾）**：Result 后补 1 句可复用判断原则：*"That's how I operate—I find the problem nobody wants to own and I own it."*
- **反直觉复盘（Zero-Ego）**：讲推翻自己最初假设的时刻：
  > *"The biggest learning was that our initial risk model overestimated the frequency of this failure mode; after production samples, we rewrote our eval set entirely."*

### 技巧 6｜控制信息带宽：Zoom In / Zoom Out & 2–3 个 High-Leverage Action
- **Zoom In（放大细节）**：*"Let me zoom into how we validated that threshold."*
- **Zoom Out（抽离拔高）**：*"Stepping back from the implementation detail, the lasting framework we built here is reusable across all high-risk rollouts."*
- **只留 2–3 个改变结果的关键动作**：
  > *"I focused on two levers: first, a tiered exposure ramp; second, a pre-agreed stop-loss metric with stakeholders."*

---

## 二、新增 8 个高频缺失场景话术（场景 12–19，与场景 1–11 零重叠）

### 场景 12｜被追问 Alternatives："为什么不选其他方案？"
**心法**：展示方案空间思考，主动标注每个备选方案的**主要代价**。
> *"We considered two other approaches. Option B was simpler but left us without observability; Option C reduced risk but added 6 weeks of engineering lift. That's why I landed on this hybrid path, with a fallback to C if our early signals looked bad."*

### 场景 13｜犯错 / 事故后，如何修复与 Stakeholder 的信任？
**心法**：先隔离止损、给足可见度，再把教训固化进上线前检查清单。
> *"First, I separated remediation from root-cause work to give them immediate visibility. Then I scheduled recurring check-ins until we proved the fix was stable, and codified the lesson into our pre-launch checklist so this wouldn't repeat."*

### 场景 14｜Hard Tradeoff 持续逼你二选一
**心法**：不骑墙也不武断，按**风险分层与触发条件**给出清晰切换规则。
> *"It depends on our risk tier. For low-risk preview traffic, I'd pick the faster lightweight guardrail. For enterprise production traffic, I'd prioritize the stronger offline eval gate, even with latency overhead."*

### 场景 15｜指出你的方案有第二种叠加风险（Compound Failure）
**心法**：接纳并切分——可实时监控的可逆风险 vs 必须上线前硬拦截的不可逆伤害。
> *"That compound risk is real. I would split it into two buckets: the reversible risk we can monitor in real time, and the irreversible harm risk that needs a hard gate before launch."*

### 场景 16｜说服更资深专家 / 模型研究员（Senior Researcher / Security Lead）
**心法**：不空谈模型理论，用**生产实证 failure mode + 小范围对照测试**对齐。
> *"I didn't try to debate model capability directly. Instead I framed it around production failure modes we had already seen with similar models, and proposed a small controlled test to surface the gap before broad rollout."*

### 场景 17｜开放式设计题思路散开时结构化锚定（Decode → Select → Deliver）
**心法**：先用自己的话解码对方意图，再声明 4 段式框架，最后主动暴露最敏感假设。
> *"Before I jump to solutions, let me make sure I'm solving the right problem. It sounds like the core tension is between [A] and [B]. To work through this, I usually break it into four parts: risk taxonomy, detection controls, escalation paths, and post-incident learning loops."*
> *"This answer is most sensitive to [Assumption X]—if reality turns out to be [Y], my priority order flips."*

### 场景 18｜判断 Residual Risk 拦不拦（FDE 核心灵魂题）
**心法**：双维测试——可检测性（Detectable）× 可逆性（Reversible）。
> *"My test is twofold: first, can we detect it reliably once it's live? Second, is the harm reversible if it occurs? If both answers are no, we hold it back regardless of business upside."*

### 场景 19｜工程抱怨护栏太贵、延迟太高
**心法**：不站在安全制高点施压，用**高风险切片分级灰度**协商。
> *"I hear the latency constraint. Instead of enforcing this guardrail for 100% of traffic, could we apply it only to the high-risk segment first, and measure both harm rate and performance impact?"*

---

## 三、ESL 口述节奏、信息流与 AI Lab 文化软技巧

1. **用结构代替口音（降噪四步信号）**：确保每个回答都能被清晰听到 \`Clarify → Structure → Trade-offs → Recommendation\`。
2. **Signpost 路标词（克制使用）**：\`For context\`（背景） / \`The core tension here\`（权衡） / \`What changed after that\`（结果） / \`One critical caveat\`（边界限制） / \`As a follow-up\`（长期沉淀）。
3. **数字口述习惯：量级先行，精确数字殿后**：
   - ❌ *"We saw 12.7% reduction in harmful outputs"*
   - ✅ *"We saw a double-digit reduction in harmful outputs, around 12.7%"*
4. **少用连续 \`but\`，改用 \`and\` / \`however\`**：\`and\` 叠加约束，\`however\` 引出关键权衡点，避免听起来不断自我否定。
5. **Strategic Silence（战略性静气）**：在 Stakes、核心决策、Trade-off 之前刻意停顿 **0.5–1 秒**；思考时宁可安静 1–2 秒，也绝不用 \`um / like / you know\` 填充杂音。
6. **AI Lab 书面文化与 Low-Ego 语言**：
   - 体现 One-pager 压缩感：*"If I were to write this as a one-pager, the core argument would be..."*
   - 服从证据而非立场：*"My initial instinct was A, but the data / [stakeholder]'s framing on Y made me change my mind."*
   - 展示技术尊重：*"I sat with the research lead to understand the eval limitations before deciding the rollout tier."*

---

## 四、FDE / FDPM 专属沟通红线 & 客户信号顺序

1. **客户信号永远优先于技术信号**：开场前几分钟先讲涉及具体 Stakeholder 与真实客户约束的故事，证明你能“跟客户坐下来谈”，再展开工程/架构深度（避免被错贴成纯 Staff Engineer）。
2. **部署分诊（Deployment Triage）**：客户不采用时，先排查 **权限 / 数据 / 工作流不匹配** 三类阻塞点，再谈功能设计。
3. **三大绝对红线（必避坑）**：
   - ❌ *"We can eliminate all risk."* → ✅ *"We can contain risk, reduce likelihood, and build fast detection for residual risk."*
   - ❌ 把安全说成 *"blocking business"* → ✅ *"Safety controls let us ship this feature sustainably, without creating irreversible customer harm."*
   - ❌ 堆砌模型/Eval 术语不落地 → ✅ 每讲一个技术名词，立刻绑定一句：**what customer/production failure mode this mitigates**。`;

export const ELEVEN_SCENARIOS_MODULE: CourseModuleSection = {
  id: 'self-intro-11-scenarios-mod',
  title: '高情商临场接话与突发应对（11 场景汉语 + Appendix F + 10 场景原版）',
  description:
    '第 1 节为完整 11 场景汉语话术，第 2 节为 Appendix F（L7/FDE 叙事升级 + 场景 12–19 + 口述节奏），第 3 节为 00-CONVERSATIONAL-HOOKS 英文原版。',
  titleStyle: {
    fontFamily: 'sans',
    fontSize: 'lg',
  },
  subSections: [
    {
      id: 'self-intro-11-scenarios-sub-1',
      title: '11 Scenarios + Appendix F + 8 Hooks',
      titleStyle: {
        fontFamily: 'sans',
        fontSize: 'base',
      },
      lessons: [
        {
          id: 'self-intro-11-scenarios-les-1',
          title: '1. 汉语版：11 种面试高情商临场话术（场景 1–11 完整合集）',
          kind: 'lesson',
          summary:
            '涵盖零瞎编、被质疑、被打断、卡壳、跑偏、没听清、奇葩假设、防 Chinglish、开场破冰、控时收尾与反问收官的完整 11 场景话术。',
          published: true,
          completed: false,
          content: MERGED_11_SCENARIOS_MD,
          contentHtml: mdToStyledHtml(MERGED_11_SCENARIOS_MD),
        },
        {
          id: 'self-intro-11-scenarios-les-appf',
          title: '2. Appendix F｜L7 & FDE 叙事升级、新增场景 12–19 与口述节奏',
          kind: 'lesson',
          summary:
            'Storytelling 7 招（Stakes 钩子/权衡三角/I vs We/STAR+）、场景 12–19（Alternatives/信任修复/Hard Tradeoff/Residual Risk）、ESL 节奏与 FDE 红线。',
          published: true,
          completed: false,
          content: APPENDIX_F_PLAYBOOK_MD,
          contentHtml: mdToStyledHtml(APPENDIX_F_PLAYBOOK_MD),
        },
        {
          id: 'self-intro-11-scenarios-les-2',
          title: '3. 00-CONVERSATIONAL-HOOKS（8 种面试突发场景话术 Playbook）',
          kind: 'lesson',
          summary:
            'High-EQ Interview Vibe & Curveball Playbook (10 Scenarios) — 英文原版口语接话、过渡、防 Chinglish、高管极简纪律与反细节陷阱句式。',
          published: true,
          completed: false,
          content: CONVERSATIONAL_HOOKS_8_MD,
          contentHtml: mdToStyledHtml(CONVERSATIONAL_HOOKS_8_MD),
        },
      ],
    },
  ],
};
