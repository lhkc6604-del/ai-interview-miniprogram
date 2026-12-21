// 实战面试 AI 引擎
// 与模拟面试的本地题库不同，实战面试完全由云端大模型驱动：
//   1) planInterview 结合简历 + JD + 岗位，定制一组真实场景题 + 开场白
//   2) followUp      根据候选人的回答，动态追问一个细节
//   3) evaluate      根据全部作答，生成带维度的评分报告
//
// 设计原则：可插拔、可降级。
//   - 由外部注入 chat(messages, callback) 调用云端模型；
//   - 未注入 chat 或调用失败时，退回本地样例，保证界面链路永远能跑通。

var PRACTICAL_MODEL = 'deepseek-v4.1-flash'; // 面试文本推理：性价比+响应速度最佳，可改为 hy4flash-free 省钱

var chatFn = null;
function setChat(fn) { chatFn = fn; }
function hasChat() { return typeof chatFn === 'function'; }

// ---------- 通用工具 ----------
function extractJSON(text) {
  if (!text) return null;
  var s = String(text).trim();
  // 去掉 markdown 代码围栏
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  // 优先取第一个 { 到最后一个 }
  var start = s.indexOf('{');
  var end = s.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try { return JSON.parse(s.slice(start, end + 1)); } catch (e) { /* 继续尝试 */ }
  }
  // 再尝试数组
  var aStart = s.indexOf('[');
  var aEnd = s.lastIndexOf(']');
  if (aStart >= 0 && aEnd > aStart) {
    try { return JSON.parse(s.slice(aStart, aEnd + 1)); } catch (e2) { /* 放弃 */ }
  }
  return null;
}

function safeStr(v) { return v == null ? '' : String(v).trim(); }

// 把 profile 压成给模型看的简明文本。
// 优先使用 AI 识别出的真实大项（title + items），否则回退扁平字段。
function profileToText(profile) {
  if (!profile) return '（未提供简历信息）';

  // 优先：真实大项
  if (Array.isArray(profile.sections) && profile.sections.length) {
    var blocks = [];
    profile.sections.forEach(function (sec) {
      var title = safeStr(sec && sec.title);
      var items = Array.isArray(sec && sec.items) ? sec.items : [];
      var body = items.map(safeStr).filter(Boolean).join('；');
      if (title || body) blocks.push('【' + (title || '其他') + '】' + body);
    });
    if (blocks.length) return blocks.join('\n');
  }

  // 回退：旧扁平字段
  var lines = [];
  var map = [
    ['name', '姓名'], ['gender', '性别'], ['age', '年龄'],
    ['education', '学历'], ['school', '学校'], ['major', '专业'],
    ['experienceYears', '工作年限'], ['targetPosition', '期望岗位'],
    ['summary', '个人简介'], ['projects', '项目经历'],
  ];
  map.forEach(function (pair) {
    var v = safeStr(profile[pair[0]]);
    if (v) lines.push(pair[1] + '：' + v);
  });
  var skills = profile.skills;
  if (Array.isArray(skills) && skills.length) lines.push('技能：' + skills.join('、'));
  return lines.length ? lines.join('\n') : '（简历信息为空）';
}

// ---------- Prompt ----------
var PLAN_SYSTEM = '你是一位资深、专业的中文面试官，擅长结合候选人的真实简历和岗位 JD 设计高区分度的面试题。'
  + '你只输出 JSON，不输出任何多余文字、解释或 markdown 围栏。';

function buildPlanPrompt(ctx) {
  var profileText = profileToText(ctx.profile);
  var jd = safeStr(ctx.jd) || '（未提供 JD，请根据岗位名称推断典型任职要求）';
  var count = ctx.count || 5;
  return '请为下面的候选人设计一场真实的面试。\n\n'
    + '【候选人简历】\n' + profileText + '\n\n'
    + '【应聘岗位】\n' + safeStr(ctx.positionName || '目标岗位') + '\n\n'
    + '【岗位 JD】\n' + jd + '\n\n'
    + '要求：\n'
    + '1. 题目必须紧密结合简历里的具体经历、技能、项目，以及 JD 里的任职要求，像真实的该岗位面试官会问的问题。\n'
    + '2. 覆盖不同维度（如项目深挖 / 专业能力 / 场景判断 / 协作沟通 / 自我认知），由浅入深。\n'
    + '3. 给出 ' + count + ' 道题，每题含 category（短标签）、text（问题原文，60字以内）、hint（答题思路提示）、keywords（3-5个答题关键点数组）。\n'
    + '4. opening 是一段面试官开场白（40-70字），要点出已看过其简历和 JD，自然、专业、有温度。\n\n'
    + '严格按此 JSON 结构输出（不要 markdown 围栏）：\n'
    + '{"opening":"...","questions":[{"category":"...","text":"...","hint":"...","keywords":["..."]}]}';
}

function buildFollowUpPrompt(ctx) {
  var q = safeStr(ctx.question);
  var a = safeStr(ctx.answer);
  var round = ctx.round || 1;
  return '你是正在面试候选人的资深面试官。刚才的问题和候选人的回答如下：\n\n'
    + '【问题】' + q + '\n'
    + '【候选人回答】' + (a || '（候选人跳过未答）') + '\n\n'
    + '请基于他的回答内容，追问 ' + round + ' 个能深挖细节的具体问题（例如追问数据、原因、他个人的贡献、结果验证等）。'
    + '要求：像真实面试官一样自然、犀利但不失礼貌；必须紧扣他刚才说的具体内容，不要问无关的泛泛问题；中文；直接输出问题文本，不要编号、不要解释、不要 JSON。';
}

function buildEvaluatePrompt(ctx) {
  var qa = ctx.qaList || [];
  var qaText = qa.map(function (item, i) {
    return '第' + (i + 1) + '题【' + safeStr(item.category || '问题') + '】\n问：' + safeStr(item.question)
      + '\n答：' + (safeStr(item.answer) || '（未作答）');
  }).join('\n\n');
  return '你是一位严格的中文面试官，请根据候选人的面试作答打分并给出专业点评。\n\n'
    + '【岗位】' + safeStr(ctx.positionName || '目标岗位') + '\n\n'
    + '【全部问答】\n' + qaText + '\n\n'
    + '要求：\n'
    + '1. 每题打 0-100 分，点评要具体、指出问题所在，并给出可执行的改进建议，不要空话套话。\n'
    + '2. totalScore 为各题加权平均分（整数）；grade 为四档之一：表现优秀 / 表现良好 / 继续加油 / 需要加强。\n'
    + '3. dimensions 固定 4 项：逻辑结构、内容深度、岗位匹配、表达完整，各给 0-100 分。\n'
    + '4. summary 是总体评价（80-140字）；suggestion 是最该优先提升的一点及具体做法（50-90字）。\n\n'
    + '严格按此 JSON 结构输出（不要 markdown 围栏）：\n'
    + '{"totalScore":70,"grade":"表现良好","summary":"...","suggestion":"...",'
    + '"dimensions":[{"name":"逻辑结构","score":70},{"name":"内容深度","score":68},{"name":"岗位匹配","score":72},{"name":"表达完整","score":70}],'
    + '"reviews":[{"score":70,"feedback":"...","improvement":"..."}]}\n'
    + '注意 reviews 数量必须与题目数一致，顺序一致。';
}

// ---------- 调用封装 ----------
function callJSON(system, user, fallback, cb) {
  if (!hasChat()) { cb(fallback()); return; }
  var messages = [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
  var settled = false;
  // 超时保护：25 秒未返回则降级，避免界面永久转圈
  var timer = setTimeout(function () {
    if (settled) return;
    settled = true;
    cb(fallback());
  }, 25000);

  chatFn(messages, function (err, text) {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    if (err) { cb(fallback()); return; }
    var data = extractJSON(text);
    if (!data) { cb(fallback()); return; }
    cb(data);
  });
}

// ---------- 对外能力 ----------
function normalizeQuestions(list, count) {
  if (!Array.isArray(list) || !list.length) return mockQuestions(count);
  return list.slice(0, count).map(function (q, i) {
    return {
      category: safeStr(q.category) || '综合问答',
      text: safeStr(q.text) || ('请介绍一下你在' + safeStr(q.category || '相关领域') + '的经验。'),
      hint: safeStr(q.hint) || '先给结论，再用具体案例和数据展开。',
      keywords: Array.isArray(q.keywords) ? q.keywords.filter(Boolean).map(safeStr) : [],
    };
  });
}

function planInterview(ctx, cb) {
  var count = ctx.count || 5;
  callJSON(PLAN_SYSTEM, buildPlanPrompt(ctx), function () {
    return { opening: '你好，我看过你的简历和这份岗位要求，我们开始今天的面试吧。请先做一个简短的自我介绍。', questions: mockQuestions(count) };
  }, function (data) {
    cb({
      opening: safeStr(data.opening) || '你好，我们开始今天的面试吧。',
      questions: normalizeQuestions(data.questions, count),
      isReal: hasChat(),
    });
  });
}

function followUp(ctx, cb) {
  var fallbackText = '你能结合一个具体的例子，再展开讲讲刚才的经历吗？当时的数据结果怎么样？';
  if (!hasChat()) { cb(null, fallbackText); return; }
  var messages = [
    { role: 'system', content: '你是一位资深中文面试官，只输出追问问题文本，不要任何多余内容。' },
    { role: 'user', content: buildFollowUpPrompt(ctx) },
  ];
  var settled = false;
  var timer = setTimeout(function () {
    if (settled) return;
    settled = true;
    cb(null, fallbackText);
  }, 25000);
  chatFn(messages, function (err, text) {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    if (err || !safeStr(text)) { cb(null, fallbackText); return; }
    // 去掉可能的引号/编号/markdown
    var clean = safeStr(text).replace(/^```[\s\S]*?```/g, '').replace(/^[\d]+[.、)]\s*/, '').replace(/^["'“”]/, '').replace(/["'“”]$/, '');
    cb(null, clean.slice(0, 300) || fallbackText);
  });
}

function evaluate(ctx, cb) {
  var qaList = ctx.qaList || [];
  callJSON('你是一位严格的中文面试官，只输出指定结构的 JSON，不要多余文字。', buildEvaluatePrompt(ctx), function () {
    return mockReport(qaList, ctx);
  }, function (data) {
    var reviews = Array.isArray(data.reviews) ? data.reviews : [];
    var dims = Array.isArray(data.dimensions) && data.dimensions.length === 4 ? data.dimensions : mockReport(qaList, ctx).dimensions;
    var total = Number(data.totalScore);
    if (!isFinite(total)) total = 70;
    total = Math.max(0, Math.min(100, Math.round(total)));
    var grade = safeStr(data.grade) || (total >= 85 ? '表现优秀' : total >= 70 ? '表现良好' : total >= 55 ? '继续加油' : '需要加强');
    cb({
      totalScore: total,
      grade: grade,
      summary: safeStr(data.summary) || mockReport(qaList, ctx).summary,
      suggestion: safeStr(data.suggestion) || mockReport(qaList, ctx).suggestion,
      dimensions: dims.map(function (d) { return { name: safeStr(d.name) || '维度', score: Math.max(0, Math.min(100, Number(d.score) || 60)) }; }),
      reviews: qaList.map(function (q, i) {
        var r = reviews[i] || {};
        return {
          number: i + 1,
          category: safeStr(q.category) || '问题',
          question: safeStr(q.question),
          answer: safeStr(q.answer),
          score: Math.max(0, Math.min(100, Number(r.score) || 60)),
          feedback: safeStr(r.feedback) || '回答已记录，建议进一步补充具体案例与数据。',
          improvement: safeStr(r.improvement) || '建议按「结论 → 理由 → 案例 → 结果」的结构重新组织答案。',
          expanded: i === 0,
        };
      }),
      isReal: true,
    });
  });
}

// ---------- 本地降级样例 ----------
function mockQuestions(count) {
  var pool = [
    { category: '项目深挖', text: '介绍一个你最能体现能力的项目，你在其中承担什么角色、解决了什么问题？', hint: '用 STAR 法则，交代背景、任务、行动、结果，尽量给出数据。', keywords: ['背景', '角色', '方案', '结果'] },
    { category: '专业能力', text: '结合你的简历，说说你最擅长的技术或技能，以及一个把它用好的真实案例。', hint: '先说掌握程度，再给具体场景和产出。', keywords: ['技能', '案例', '产出'] },
    { category: '场景判断', text: '如果工作中遇到需求紧急但资源不足的情况，你会怎么处理和权衡？', hint: '体现拆解、优先级、沟通和兜底方案。', keywords: ['优先级', '沟通', '方案'] },
    { category: '协作沟通', text: '讲一次你和他人意见不一致的经历，你是如何推进并达成结果的？', hint: '展现同理心、说服力和结果导向。', keywords: ['分歧', '沟通', '结果'] },
    { category: '自我认知', text: '你觉得自己目前最需要提升的能力是什么？准备怎么补？', hint: '诚实、具体、有行动计划，避免假大空。', keywords: ['不足', '计划', '行动'] },
    { category: '结果验证', text: '你做过的事情里，哪一件事的结果最让你有成就感？为什么？', hint: '给出可量化的结果和你的独特贡献。', keywords: ['结果', '数据', '贡献'] },
    { category: '岗位理解', text: '你怎么理解这个岗位的核心价值？你觉得自己凭什么能胜任？', hint: '结合 JD 和自身经历，做匹配论证。', keywords: ['岗位', '匹配', '优势'] },
    { category: '失败复盘', text: '讲一次你的失败经历，事后你有哪些具体改变？', hint: '不甩锅，给出复盘结论和方法论升级。', keywords: ['失败', '复盘', '改变'] },
  ];
  return pool.slice(0, Math.min(count, pool.length));
}

function mockReport(qaList, ctx) {
  var list = qaList || [];
  var reviews = list.map(function (q, i) {
    var answer = safeStr(q.answer);
    var len = answer.length;
    var score = len ? Math.max(40, Math.min(92, 50 + Math.floor(len / 8))) : 30;
    return {
      number: i + 1,
      category: safeStr(q.category) || '问题',
      question: safeStr(q.question),
      answer: answer,
      score: score,
      feedback: len >= 80 ? '回答比较充分，能看出你的思路，建议再补充具体的数据结果。' : '回答偏简洁，建议展开具体案例、方法和结果，让回答更有说服力。',
      improvement: '参考结构：先给结论，再用「背景-行动-结果」展开，并给出可量化的数据。',
      expanded: i === 0,
    };
  });
  var avg = reviews.length ? Math.round(reviews.reduce(function (s, r) { return s + r.score; }, 0) / reviews.length) : 60;
  return {
    totalScore: avg,
    grade: avg >= 85 ? '表现优秀' : avg >= 70 ? '表现良好' : avg >= 55 ? '继续加油' : '需要加强',
    summary: '这是一份基于演示模式的评估报告（未连接 AI）。共 ' + reviews.length + ' 道题，平均 ' + avg + ' 分。连接云端 AI 后将结合你的简历与回答生成更精准的点评。',
    suggestion: '优先提升「内容深度」：每个观点都配一个真实案例和可量化的数据结果。',
    dimensions: [
      { name: '逻辑结构', score: avg }, { name: '内容深度', score: Math.max(30, avg - 5) },
      { name: '岗位匹配', score: Math.max(30, avg - 2) }, { name: '表达完整', score: Math.max(30, avg - 3) },
    ],
    reviews: reviews,
  };
}

module.exports = {
  PRACTICAL_MODEL: PRACTICAL_MODEL,
  setChat: setChat,
  hasChat: hasChat,
  planInterview: planInterview,
  followUp: followUp,
  evaluate: evaluate,
  profileToText: profileToText,
  buildPlanPrompt: buildPlanPrompt,
};
