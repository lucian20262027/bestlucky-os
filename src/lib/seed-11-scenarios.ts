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

const CONVERSATIONAL_HOOKS_8_MD = `# High-EQ Interview Vibe & Curveball Playbook (8 Scenarios)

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

## Phrases to Avoid (Chinglish / Stiff Traps)
- ❌ *"Oh I really fascinate with your question"* → ✅ *"Ooh, that's a sharp angle."*
- ❌ *"Here I want to add one more point"* → ✅ *"One quick nuance there—"*
- ❌ *"Your question raises me a deeper reflection"* → ✅ *"Talking through this makes me realize—"*
- ❌ *"At the end of the answer I wanna ask you a question"* → ✅ *"I'm curious—do you see that on your team too?"*`;

export const ELEVEN_SCENARIOS_MODULE: CourseModuleSection = {
  id: 'self-intro-11-scenarios-mod',
  title: '高情商临场接话与突发应对（11 场景汉语 + 8 场景英文原版）',
  description:
    '第 1 节合并为完整 11 种场景汉语话术，第 2 节为 00-CONVERSATIONAL-HOOKS 英文原版 8 场景 Playbook。',
  titleStyle: {
    fontFamily: 'sans',
    fontSize: 'lg',
  },
  subSections: [
    {
      id: 'self-intro-11-scenarios-sub-1',
      title: '11 Scenarios (CN) + 8 Hooks (EN)',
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
          id: 'self-intro-11-scenarios-les-2',
          title: '2. 00-CONVERSATIONAL-HOOKS（8 种面试突发场景话术 Playbook）',
          kind: 'lesson',
          summary:
            'High-EQ Interview Vibe & Curveball Playbook (8 Scenarios) — 英文原版口语接话、过渡、防 Chinglish 与高频突发句式。',
          published: true,
          completed: false,
          content: CONVERSATIONAL_HOOKS_8_MD,
          contentHtml: mdToStyledHtml(CONVERSATIONAL_HOOKS_8_MD),
        },
      ],
    },
  ],
};
