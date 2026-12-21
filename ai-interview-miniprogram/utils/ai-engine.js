// 本地模拟 AI 评分引擎：无需网络与 API Key，基于关键词覆盖、结构信号和答案长度生成评估。
// 后续接入真实大模型时，只需替换 evaluateAnswer / generateReport 的实现，页面层无需改动。

const STRUCTURE_WORDS = [
  '首先', '其次', '最后', '第一', '第二', '第三', '总的来说',
  '例如', '比如', '因此', '结果', '数据显示', '背景', '目标',
  '我的做法是', '一方面', '另一方面', '综上',
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function evaluateAnswer(answer, question) {
  const text = (answer || '').trim();
  const length = text.length;
  const keywords = (question && question.keywords) || [];
  const hits = keywords.filter(function (word) {
    return text.indexOf(word) >= 0;
  });
  const structureHits = STRUCTURE_WORDS.filter(function (word) {
    return text.indexOf(word) >= 0;
  });
  const hint = (question && question.hint) || '先拆解问题，再给出结论，并用案例支撑。';

  if (length === 0) {
    return {
      score: 0,
      hits: [],
      structureHits: [],
      feedback: '本题未作答。真实面试中遇到不熟的问题，也可以诚实说明现有思路和学习路径。',
      improvement: '参考思路：' + hint,
    };
  }

  let score = 44 + Math.min(30, Math.floor(length / 5)) + hits.length * 4 + Math.min(9, structureHits.length * 3);
  if (length < 30) score -= 12;
  if (length > 400) score -= 5;
  score = clamp(score, 26, 96);

  let feedback;
  if (score >= 85) {
    feedback = '回答覆盖了多数关键点，逻辑完整、表达有层次，接近真实面试中的高分回答。';
  } else if (score >= 70) {
    feedback = '整体思路清晰，主要观点已经表达出来；如果再补充具体案例或数据，会更有说服力。';
  } else if (score >= 55) {
    feedback = '方向基本正确，但关键点覆盖不够全面，部分表述还停留在概念层面。';
  } else {
    feedback = '回答偏简短或缺少关键论证，建议按「结论 → 理由 → 案例 → 结果」的结构重新组织。';
  }
  feedback += ' 本题作答 ' + length + ' 字，命中 ' + hits.length + '/' + keywords.length + ' 个关键点。';

  const missing = keywords.filter(function (word) {
    return hits.indexOf(word) < 0;
  }).slice(0, 3);
  const improvement = missing.length > 0
    ? '可以补充这些角度：' + missing.join('、') + '。参考思路：' + hint
    : '关键点覆盖较全，可以再补充一个具体案例和量化结果，让答案更可信。参考思路：' + hint;

  return {
    score: score,
    hits: hits,
    structureHits: structureHits,
    feedback: feedback,
    improvement: improvement,
  };
}

function generateReport(session) {
  const questions = session.questions || [];
  const answers = session.answers || [];
  let totalStructure = 0;
  let totalHits = 0;
  let totalLength = 0;
  let sumScore = 0;
  let answeredCount = 0;

  const reviews = questions.map(function (question, index) {
    const raw = answers[index];
    const answer = typeof raw === 'string' ? raw : (raw && raw.answer) || '';
    const result = evaluateAnswer(answer, question);
    totalStructure += result.structureHits.length;
    totalHits += result.hits.length;
    totalLength += answer.trim().length;
    sumScore += result.score;
    if (answer.trim().length > 0) answeredCount += 1;
    return {
      number: index + 1,
      category: question.category,
      question: question.text,
      answer: answer,
      score: result.score,
      feedback: result.feedback,
      improvement: result.improvement,
      expanded: index === 0,
    };
  });

  const totalScore = reviews.length ? Math.round(sumScore / reviews.length) : 0;
  const grade = totalScore >= 85 ? '表现优秀' : totalScore >= 70 ? '表现良好' : totalScore >= 55 ? '继续加油' : '需要加强';
  const dimensions = [
    { name: '逻辑结构', score: clamp(48 + totalStructure * 4, 30, 96) },
    { name: '内容深度', score: clamp(42 + Math.round(totalLength / Math.max(1, reviews.length * 6)), 30, 96) },
    { name: '岗位匹配', score: clamp(45 + totalHits * 4, 30, 96) },
    { name: '表达完整', score: clamp(Math.round(sumScore / Math.max(1, reviews.length) * 0.9 + answeredCount / Math.max(1, reviews.length) * 10), 30, 96) },
  ];

  let summary = '本次「' + (session.positionName || '岗位') + ' · ' + (session.difficultyName || '面试') + '」共 ' + reviews.length + ' 道题，作答 ' + answeredCount + ' 道，平均得分 ' + totalScore + ' 分。';
  if (totalScore >= 85) {
    summary += '你的回答结构清楚、关键点覆盖较全，已具备较好的面试表达基础。下一步建议补充更具体的项目数据与结果量化。';
  } else if (totalScore >= 70) {
    summary += '整体表现稳定，观点表达较完整。建议针对薄弱题目补充案例细节，让回答从「讲道理」升级为「讲证据」。';
  } else if (totalScore >= 55) {
    summary += '基本方向没有问题，但关键点覆盖和结构感仍有提升空间。建议每题先给结论，再用 2 个理由和 1 个案例展开。';
  } else {
    summary += '目前回答偏简短，建议先熟悉岗位的高频考点，练习用 STAR 法则组织答案，并保证每题作答 100 字以上。';
  }

  let weakest = dimensions[0];
  for (let i = 1; i < dimensions.length; i += 1) {
    if (dimensions[i].score < weakest.score) weakest = dimensions[i];
  }
  const suggestion = '优先提升「' + weakest.name + '」：' + (
    weakest.name === '逻辑结构' ? '每题使用「首先 / 其次 / 最后」分层表达。'
      : weakest.name === '内容深度' ? '补充具体案例、数据结果和方法细节。'
        : weakest.name === '岗位匹配' ? '围绕岗位职责准备关键词与对应经历。'
          : '保证每题完整作答，避免只写结论。'
  );

  return {
    totalScore: totalScore,
    grade: grade,
    summary: summary,
    suggestion: suggestion,
    dimensions: dimensions,
    reviews: reviews,
    answeredCount: answeredCount,
    durationSec: session.durationSec || 0,
  };
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return (minutes < 10 ? '0' : '') + minutes + ':' + (rest < 10 ? '0' : '') + rest;
}

function formatDate(date) {
  const target = date || new Date();
  const month = target.getMonth() + 1;
  const day = target.getDate();
  const hours = target.getHours();
  const minutes = target.getMinutes();
  return target.getFullYear() + '-' + (month < 10 ? '0' : '') + month + '-' + (day < 10 ? '0' : '') + day
    + ' ' + (hours < 10 ? '0' : '') + hours + ':' + (minutes < 10 ? '0' : '') + minutes;
}

// 追问库：按题目分类准备 2 条追问，让对话式面试有「动态追问」的体验。
// 本地演示版用规则选择；接入真实 LLM 时只需替换本函数，页面层无需改动。
const FOLLOW_UP_LIBRARY = {
  '基础知识': [
    '你刚才提到的这个概念，能结合一个你做过的具体例子再讲讲吗？',
    '这个知识点在实际项目里最容易踩的坑是什么，你是怎么避开的？',
  ],
  '语言特性': [
    '能说说你在什么场景下真正用过它吗？当时的取舍是什么？',
    '如果让你给一个新手讲清楚它，你会怎么打比方？',
  ],
  '浏览器': [
    '你在实际项目里遇到过相关的问题吗？当时是怎么定位和解决的？',
    '如果这个问题发生在生产环境，你的排查顺序是什么？',
  ],
  '框架原理': [
    '你在项目里是怎么应用这一点的？有没有做过相关的优化？',
    '如果团队里有人理解错了这个机制，会造成什么问题？',
  ],
  '性能优化': [
    '你说的方法里，哪一个是你实际验证过效果的？数据大概是多少？',
    '如果只能优化一个点，你会优先选哪个？为什么？',
  ],
  '异步编程': [
    '能举一个你踩过的异步相关的坑吗？最后是怎么解决的？',
    '在真实项目里你怎么保证这段逻辑的错误不会漏掉？',
  ],
  '工程实践': [
    '这套方案在你们团队落地时，遇到的最大阻力是什么？',
    '如果重新做一次，你会在哪些地方调整？',
  ],
  '岗位认知': [
    '结合你过去的经历，哪一点最能说明你适合这个岗位？',
    '你怎么看这个岗位和其他岗位的协作边界？',
  ],
  '需求分析': [
    '能举一个你把「用户描述」转化成「真实需求」的具体例子吗？',
    '如果用户的诉求和公司目标冲突，你会怎么权衡？',
  ],
  '流程方法': [
    '这个流程里你觉得最容易出问题的环节是哪一个？怎么防范？',
    '如果项目时间被压缩一半，你会砍掉哪些步骤？',
  ],
  '用户研究': [
    '你做过最有价值的一次用户调研是什么？结论怎么影响了决策？',
    '如果样本很少，你怎么保证结论不偏？',
  ],
  '优先级': [
    '能说一个你曾经否掉一个需求的真实案例吗？依据是什么？',
    '如果各方都说自己的需求最紧急，你怎么拍板？',
  ],
  '数据分析': [
    '你刚才说的分析思路，第一步会看哪个具体指标或维度？',
    '如果数据本身就有问题，你怎么发现并应对？',
  ],
  '产品规划': [
    '能讲一个你从 0 到 1 推动过的项目吗？最关键的一步是什么？',
    '如果 MVP 验证结果不达预期，你会怎么调整？',
  ],
  '协作沟通': [
    '举一个你和研发意见不一致的真实案例，最后怎么达成一致的？',
    '如果对方始终不配合，你的底线方案是什么？',
  ],
  '指标体系': [
    '你之前负责的产品，北极星指标是什么？为什么选它？',
    '如果指标涨了但用户没变好，你会怎么反思指标本身？',
  ],
  '需求管理': [
    '你如何处理「老板临时插需求」和「原有承诺」之间的冲突？',
    '能举一个你成功管理上级预期的例子吗？',
  ],
  'SQL': [
    '能写一句你最常用的、能体现这个知识点的 SQL 吗？说说思路。',
    '如果这张表数据量上亿，你会怎么优化这条查询？',
  ],
  '统计基础': [
    '能举一个真实业务场景说明你会用哪个统计量吗？',
    '如果数据里有明显的异常值，你会怎么处理再下结论？',
  ],
  '实验方法': [
    '你做过印象最深的一次 A/B 测试是什么？结论是什么？',
    '如果实验结果不显著，你会直接上线还是继续验证？',
  ],
  '数据可视化': [
    '你做看板时，怎么决定放哪些图、不放哪些？',
    '如果业务方看不懂你的图，你会怎么调整？',
  ],
  '数据处理': [
    '你遇到过最棘手的数据质量问题是什么？怎么解决的？',
    '你怎么在「数据完整」和「分析时效」之间做取舍？',
  ],
  '业务分析': [
    '你刚才的拆解里，第一步会先拉哪些数据？',
    '如果拆解后仍找不到原因，你下一步怎么排查？',
  ],
  '统计陷阱': [
    '能举一个你差点被数据误导的真实案例吗？',
    '你会在报告里加哪些说明来避免别人误读？',
  ],
  '建模方法': [
    '你做过最完整的一个模型是什么？上线后效果如何？',
    '如果模型效果很好但业务不用，你会怎么定位问题？',
  ],
  '实验排查': [
    '如果确认是分流问题，你具体会查哪些日志或配置？',
    '修复后你怎么验证问题真的解决了？',
  ],
  '数据治理': [
    '你推动口径统一时，怎么说服不同部门接受同一套定义？',
    '你怎么防止口径文档写完就没人维护？',
  ],
  '活动运营': [
    '能复盘一场你做过的活动，说说最关键的三个动作吗？',
    '如果同样的活动再做一次，你会砍掉哪个环节？',
  ],
  '效果评估': [
    '你通常怎么看一场活动「到底值不值」？',
    '如果 ROI 达标但用户口碑变差，你怎么算这笔账？',
  ],
  '用户运营': [
    '你做用户分层时用的具体规则是什么？效果如何？',
    '对沉睡用户，你试过最有效的召回手段是什么？',
  ],
  '内容运营': [
    '你做过传播效果最好的一条内容是什么？做对了什么？',
    '如果内容数据突然下滑，你从哪里开始排查？',
  ],
  '增长认知': [
    '你做过成本最低但效果最好的一次增长实验是什么？',
    '你怎么判断一个增长手段是「可持续」还是「透支」？',
  ],
  '活动策划': [
    '在有限预算下，你怎么决定把钱花在哪个渠道？',
    '活动机制的裂变点你怎么设计，才不会羊毛党涌入？',
  ],
  '增长诊断': [
    '增长高留存低，你会先看哪个渠道的数据？',
    '如果留存问题出在产品本身，运营能做什么？',
  ],
  '会员体系': [
    '你设计的会员权益，怎么平衡成本和吸引力？',
    '怎么判断会员体系是真的有效，只是显得热闹？',
  ],
  '投放优化': [
    '你优化投放时，最先看的三个指标是什么？',
    '如果某个渠道 ROI 突然掉下来，你怎么排查？',
  ],
  '舆情处理': [
    '遇到过最严重的一次负面舆情是什么？你怎么处理的？',
    '事后你建立了什么机制来防止重演？',
  ],
  '项目深挖': [
    '你在那个项目里具体负责哪一块？能给出可验证的数据吗？',
    '如果让当时的队友评价你的贡献，他们会怎么说？',
  ],
  '故障处理': [
    '这次事故里，你个人承担的责任是什么？',
    '事后你增加了哪些机制防止再发？',
  ],
  '协作冲突': [
    '能举一个你被否定后仍坚持并最终被验证对了的例子吗？',
    '如果最终证明你是对的，你会怎么处理当时的分歧？',
  ],
  '自我认知': [
    '如果用三个词形容你自己的面试表现，你会选哪三个？',
    '你觉得面试官现在最担心你哪一点？你怎么打消？',
  ],
  '薪资谈判': [
    '除了薪资，你最看重这份工作的什么？',
    '如果预算确实卡死，你希望我们怎么补偿？',
  ],
  '压力应对': [
    '面对当众质疑，你怎么保证自己的表达不变形？',
    '如果会后证明你是错的，你会怎么做？',
  ],
  '证据意识': [
    '你说的这个数据，样本量大概是多少？',
    '如果让你现在给一个反例，你能想到吗？',
  ],
  '资源约束': [
    '没有资源时，你第一个会砍掉什么？为什么？',
    '你会怎么借力现有条件达成最低目标？',
  ],
  '失败复盘': [
    '这次失败里，你认为自己最该负责的部分是什么？',
    '后来你的方法论有什么具体改变？',
  ],
  '岗位理解': [
    '如果让你给这个岗位排一个能力优先级，你怎么排？',
    '你觉得自己目前最需要补齐的是哪一块？',
  ],
  '应急处理': [
    '当时你第一时间做了什么？多久控制住局面？',
    '如果重来，你会在哪个环节提前埋点监测？',
  ],
  '口径质疑': [
    '你和财务的口径差异，具体差在哪个定义上？',
    '你怎么让对方接受你的计算方式？',
  ],
  '观点冲突': [
    '如果最后事实证明直觉是对的，你会怎么调整你的分析？',
    '你怎么避免自己的分析陷入「确认偏误」？',
  ],
  '口径压力': [
    '在口径没对齐时给数字，你怎么标注风险才不算误导？',
    '事后你补的准确值和区间差多少？怎么解释？',
  ],
  '价值反思': [
    '如果没人用，你觉得最可能是哪个环节出了问题？',
    '你后来主动做过什么来挽回？',
  ],
  '指标陷阱': [
    '你会用什么指标来替代准确率，让业务真正买账？',
    '怎么判断一个模型结果「可操作」？',
  ],
  '价值选择': [
    '为什么是那个指标而不是别的？',
    '这个指标会不会诱发你不希望看到的行为？',
  ],
};

const GENERIC_FOLLOW_UPS = [
  '你能举一个具体的例子来说明吗？',
  '如果让你用数据或结果来支撑这个观点，你会怎么说？',
  '如果重新做一次，你会有哪些不同的做法？',
  '这个回答里，你最想让面试官记住的一句话是什么？',
];

// 根据题目分类和回答长度生成一条追问。
// 回答偏短时优先追问细节/案例；回答充分时追问结果/反思。
function generateFollowUp(question, answer, index) {
  const category = (question && question.category) || '';
  const pool = FOLLOW_UP_LIBRARY[category] || GENERIC_FOLLOW_UPS;
  const text = (answer || '').trim();
  const n = pool.length;
  let pick;

  if (text.length < 60) {
    // 回答偏短：优先追问具体案例（第 0 条），交替避免重复
    pick = pool[0];
  } else {
    // 回答较充分：按索引轮换，追问结果或反思
    pick = pool[(index || 0) % n];
  }
  return pick;
}

module.exports = {
  evaluateAnswer: evaluateAnswer,
  generateReport: generateReport,
  formatDuration: formatDuration,
  formatDate: formatDate,
  generateFollowUp: generateFollowUp,
};
