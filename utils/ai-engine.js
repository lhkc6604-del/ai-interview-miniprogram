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

module.exports = {
  evaluateAnswer: evaluateAnswer,
  generateReport: generateReport,
  formatDuration: formatDuration,
  formatDate: formatDate,
};
