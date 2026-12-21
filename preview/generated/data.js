// 本文件由 preview/sync-data.js 自动生成，请勿手动修改。
// 数据源：ai-interview-miniprogram/utils/*
// 生成时间：2026-12-21T05:51:39.377Z
window.AppData = window.AppData || {};

window.wx = window.wx || {
  getStorageSync: function (key) {
    try { var v = localStorage.getItem(key); return v == null ? '' : JSON.parse(v); }
    catch (e) { return ''; }
  },
  setStorageSync: function (key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  },
  removeStorageSync: function (key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }
};


// ===== question-bank =====

// 本地题库：4 个岗位方向 × 3 个难度 × 5 道题
// 每道题包含：分类、题干、答题思路提示、评分关键词

const POSITIONS = [
  { id: 'frontend', name: '前端工程师', icon: '</>', desc: 'HTML / CSS / JS / 框架', color: '#EEF2FF', accent: '#4F46E5' },
  { id: 'product', name: '产品经理', icon: '◈', desc: '需求 / 策略 / 协作', color: '#EFF6FF', accent: '#2563EB' },
  { id: 'data', name: '数据分析师', icon: '▤', desc: 'SQL / 指标 / 实验', color: '#ECFEFF', accent: '#0891B2' },
  { id: 'operation', name: '运营策划', icon: '✦', desc: '增长 / 活动 / 内容', color: '#FEF3EC', accent: '#EA580C' },
];

// 岗位两级结构：左侧大类 → 右侧具体岗位名
// 每个具体岗位的 bank 字段指向现有题库 key，保证出题匹配
const POSITION_GROUPS = [
  {
    id: 'tech', name: '技术研发', icon: '</>', color: '#EEF2FF', accent: '#4F46E5',
    children: [
      { id: 'fe', name: '前端开发工程师', bank: 'frontend' },
      { id: 'web', name: 'Web 前端工程师', bank: 'frontend' },
      { id: 'mini', name: '小程序工程师', bank: 'frontend' },
      { id: 'full', name: '全栈工程师（前端向）', bank: 'frontend' },
    ],
  },
  {
    id: 'product', name: '产品设计', icon: '◈', color: '#EFF6FF', accent: '#2563EB',
    children: [
      { id: 'pm', name: '产品经理', bank: 'product' },
      { id: 'gpm', name: '增长产品经理', bank: 'product' },
      { id: 'bpm', name: 'B 端产品经理', bank: 'product' },
      { id: 'ur', name: '用户研究员', bank: 'product' },
    ],
  },
  {
    id: 'data', name: '数据智能', icon: '▤', color: '#ECFEFF', accent: '#0891B2',
    children: [
      { id: 'da', name: '数据分析师', bank: 'data' },
      { id: 'ba', name: '商业分析师', bank: 'data' },
      { id: 'bi', name: 'BI 工程师', bank: 'data' },
      { id: 'do', name: '数据运营', bank: 'data' },
    ],
  },
  {
    id: 'operation', name: '市场运营', icon: '✦', color: '#FEF3EC', accent: '#EA580C',
    children: [
      { id: 'op', name: '运营策划', bank: 'operation' },
      { id: 'uo', name: '用户运营', bank: 'operation' },
      { id: 'co', name: '内容运营', bank: 'operation' },
      { id: 'go', name: '增长运营', bank: 'operation' },
    ],
  },
];

const DIFFICULTIES = [
  { id: 'basic', name: '基础面', desc: '核心概念与项目经验', count: 5, minutes: 8 },
  { id: 'advanced', name: '进阶面', desc: '场景拆解与系统思考', count: 5, minutes: 12 },
  { id: 'stress', name: '压力面', desc: '追问质疑与临场应变', count: 5, minutes: 12 },
];

const QUESTION_BANK = {
  frontend: {
    basic: [
      { category: '基础知识', text: '请解释 HTML、CSS、JavaScript 各自的作用，以及它们在页面渲染中如何协作？', hint: '从结构、样式、行为三层切入，举一个「点击按钮更新文字」的例子。', keywords: ['HTML', 'CSS', 'JavaScript', '结构', '样式', '行为'] },
      { category: '基础知识', text: '什么是盒模型？标准盒模型和 IE 盒模型的区别是什么？', hint: '说明 content / padding / border / margin 四层，并引出 box-sizing。', keywords: ['盒模型', 'content', 'padding', 'border', 'margin', 'box-sizing'] },
      { category: '语言特性', text: 'JavaScript 中 var、let、const 的区别是什么？', hint: '从作用域、变量提升、重复声明、暂时性死区四个角度回答。', keywords: ['作用域', '提升', 'let', 'const', '块级', '死区'] },
      { category: '语言特性', text: '说说你对闭包的理解，并给出一个实际使用场景。', hint: '函数与其词法环境的组合；可举私有变量、防抖节流、循环绑定例子。', keywords: ['闭包', '作用域', '函数', '私有', '防抖', '环境'] },
      { category: '浏览器', text: '什么是事件冒泡和事件捕获？如何阻止事件冒泡？', hint: '提到 addEventListener 的第三个参数与 stopPropagation。', keywords: ['冒泡', '捕获', 'stopPropagation', '事件', '监听', 'target'] },
    ],
    advanced: [
      { category: '框架原理', text: '虚拟 DOM 的作用是什么？它的 diff 策略大致是怎样的？', hint: '减少真实 DOM 操作；同层比较、key 的稳定性、组件级更新。', keywords: ['虚拟DOM', 'diff', 'key', '真实DOM', '渲染', '同层'] },
      { category: '浏览器', text: '请描述从输入 URL 到页面展示的完整过程。', hint: 'DNS 解析 → TCP 连接 → HTTP 请求 → 解析 → 渲染树 → 布局绘制。', keywords: ['DNS', 'TCP', 'HTTP', '解析', '渲染', '布局', '缓存'] },
      { category: '性能优化', text: '一个页面首屏加载超过 5 秒，你会如何系统性优化？', hint: '按网络、资源、渲染、监控分层回答，先定位瓶颈再动手。', keywords: ['CDN', '懒加载', '压缩', '缓存', '分包', '首屏', '骨架屏', '监控'] },
      { category: '异步编程', text: '谈谈 Promise 与 async/await 的关系，以及错误处理怎么做。', hint: 'Promise 状态机、微任务队列、try/catch 与 Promise.all 的失败处理。', keywords: ['Promise', 'async', 'await', '微任务', 'catch', '错误', 'all'] },
      { category: '工程实践', text: '前端如何做权限控制？按钮级权限与路由权限分别怎么实现？', hint: '路由守卫、指令/组件封装；强调后端校验才是最终防线。', keywords: ['权限', '路由', '按钮', '后端', '校验', 'token', '角色'] },
    ],
    stress: [
      { category: '项目深挖', text: '你说你主导了最复杂的项目，但简历写的是「参与」，请具体说说你负责什么。', hint: '用 STAR 讲清背景、任务、动作、结果，给出可验证的量化数据。', keywords: ['负责', '主导', '结果', '数据', '项目', '我', '交付'] },
      { category: '故障处理', text: '你写的功能上线后造成了线上事故，你会怎么处理？', hint: '先止损再复盘：定位、回滚、沟通、复盘、防再发。', keywords: ['回滚', '止损', '定位', '复盘', '沟通', '监控', '预案'] },
      { category: '协作冲突', text: '你的方案被技术负责人否定了，你会怎么办？', hint: '先理解约束，提出备选与权衡，保留结论，执行团队决策。', keywords: ['沟通', '理解', '备选', '权衡', '执行', '复盘', '决策'] },
      { category: '自我认知', text: '为什么我们要录用你，而不是另一个有三年经验的候选人？', hint: '差异化优势 + 对岗位的理解 + 可验证成果，避免贬低他人。', keywords: ['优势', '经验', '成果', '匹配', '学习', '价值', '项目'] },
      { category: '薪资谈判', text: '你的期望薪资比我们预算高 30%，你怎么看？', hint: '表达弹性，关注整体 package 与成长空间，给出可接受区间。', keywords: ['薪资', '预算', '期望', '弹性', '成长', '区间', '整体'] },
    ],
  },
  product: {
    basic: [
      { category: '岗位认知', text: '你认为产品经理的核心职责是什么？', hint: '用户价值、需求定义、跨团队协作、对结果负责。', keywords: ['用户', '需求', '价值', '协作', '结果', '产品', '体验'] },
      { category: '需求分析', text: '用户说「我想要一匹更快的马」，你怎么理解这个需求？', hint: '挖掘真实场景与痛点，区分用户描述的需求和背后的解决方案。', keywords: ['用户', '场景', '痛点', '需求', '解决方案', '本质', '动机'] },
      { category: '流程方法', text: '请描述你做过的一个需求从提出到上线的完整流程。', hint: '调研 → PRD → 评审 → 开发 → 验收 → 数据复盘。', keywords: ['调研', 'PRD', '评审', '验收', '上线', '复盘', '数据'] },
      { category: '用户研究', text: '什么是用户画像？它对产品决策有什么帮助？', hint: '人口属性、行为、场景、目标；帮助定位人群与优先级排序。', keywords: ['用户画像', '行为', '场景', '目标', '决策', '优先级', '人群'] },
      { category: '优先级', text: '你会如何判断一个功能是否值得做？', hint: '从用户价值、使用频率、开发成本、风险、战略匹配五个角度权衡。', keywords: ['价值', '成本', '频率', '优先级', '数据', '战略', '风险'] },
    ],
    advanced: [
      { category: '数据分析', text: '日活 100 万的产品，次日留存从 40% 降到 32%，你会怎么分析？', hint: '先拆维度（渠道、版本、人群、行为路径），再提出假设并验证。', keywords: ['留存', '拆解', '渠道', '版本', '人群', '路径', '数据', '验证'] },
      { category: '产品规划', text: '如何从 0 到 1 设计一款新产品？说说你的思考框架。', hint: '市场 → 用户 → 场景 → MVP → 验证 → 迭代。', keywords: ['市场', '用户', '场景', 'MVP', '验证', '迭代', '价值', '定位'] },
      { category: '协作沟通', text: '研发说「这个需求做不了，排期至少两个月」，你怎么办？', hint: '对齐目标、拆 MVP、找替代方案、协商优先级。', keywords: ['排期', 'MVP', '优先级', '替代', '沟通', '目标', '方案'] },
      { category: '指标体系', text: '你会如何定义一款产品的成功指标？请举例说明。', hint: '北极星指标 + 过程指标 + 护栏指标，并说明为什么选它。', keywords: ['指标', '北极星', '过程', '护栏', '数据', '目标', '增长'] },
      { category: '需求管理', text: '老板临时插入一个紧急需求，你如何安排手头工作？', hint: '澄清目标与截止时间，评估影响，同步相关方，记录变更。', keywords: ['紧急', '目标', '评估', '影响', '同步', '优先级', '变更'] },
    ],
    stress: [
      { category: '压力应对', text: '你负责的功能上线后数据不升反降，老板在会上质疑你，你怎么回应？', hint: '先承认事实，给出分析路径与下一步动作，会后同步结论。', keywords: ['数据', '分析', '事实', '回应', '下一步', '复盘', '承担'] },
      { category: '证据意识', text: '你说用户喜欢这个功能，有什么证据？', hint: '定性 + 定量证据，说明样本与显著性，避免主观判断。', keywords: ['数据', '证据', '用户', '访谈', '样本', '验证', '行为'] },
      { category: '资源约束', text: '如果不给你任何研发资源，你怎么达成目标？', hint: '拆解目标，寻找低成本手段，明确取舍与预期。', keywords: ['资源', '目标', '拆解', '低成本', '取舍', '预期', '方案'] },
      { category: '失败复盘', text: '你过去的产品决策中，最失败的一次是什么？', hint: '真实案例 + 归因 + 改进机制，不甩锅。', keywords: ['失败', '原因', '反思', '改进', '决策', '责任', '学习'] },
      { category: '岗位理解', text: '你怎么看「产品经理什么都要懂一点」这句话？', hint: '广度与深度的平衡，T 型能力结构，明确协作边界。', keywords: ['T型', '广度', '深度', '协作', '边界', '专业', '沟通'] },
    ],
  },
  data: {
    basic: [
      { category: 'SQL', text: 'SQL 中 WHERE、GROUP BY、HAVING 的执行顺序是怎样的？', hint: 'FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY。', keywords: ['SQL', 'WHERE', 'GROUP BY', 'HAVING', '顺序', 'SELECT'] },
      { category: '统计基础', text: '平均数、中位数和众数分别适合什么场景？', hint: '考虑异常值与偏态分布对平均数的影响。', keywords: ['平均数', '中位数', '众数', '异常值', '分布', '偏态'] },
      { category: '实验方法', text: '请解释 p-value 的含义，以及如何解读一次 A/B 测试结果。', hint: '原假设、显著性水平、置信区间，最后回到业务显著性。', keywords: ['p-value', 'A/B', '显著性', '置信区间', '假设', '业务'] },
      { category: '数据可视化', text: '常见图表有哪些？折线图、柱状图、饼图分别适合什么数据？', hint: '折线看趋势、柱状看对比、饼图看占比、散点看相关。', keywords: ['折线', '柱状', '饼图', '散点', '趋势', '对比', '占比'] },
      { category: '数据处理', text: '什么是数据清洗？常见的数据质量问题有哪些？', hint: '缺失、重复、异常、格式不一致、逻辑矛盾。', keywords: ['清洗', '缺失', '重复', '异常', '格式', '一致性', '质量'] },
    ],
    advanced: [
      { category: '业务分析', text: '某电商 GMV 环比下降 15%，请给出你的分析思路。', hint: '量价拆解 + 渠道/品类/人群维度 + 外部因素 + 假设验证。', keywords: ['GMV', '拆解', '渠道', '品类', '人群', '验证', '量', '价'] },
      { category: '统计陷阱', text: '什么是辛普森悖论？如何在分析中避免误判？', hint: '分组趋势与整体趋势相反，检查混杂变量并做分层分析。', keywords: ['辛普森', '悖论', '分组', '混杂', '分层', '变量', '整体'] },
      { category: '建模方法', text: '如何建立一个用户流失预警模型？请说出关键步骤。', hint: '定义流失、特征工程、样本不平衡、评估指标、上线监控。', keywords: ['流失', '特征', '模型', '标签', '评估', '监控', '预警'] },
      { category: '实验排查', text: 'A/B 实验出现样本比例不匹配（SRM），你会怎么排查？', hint: '分流逻辑、埋点丢失、机器人流量、日志对账。', keywords: ['SRM', '分流', '埋点', '流量', '日志', '排查', '比例'] },
      { category: '数据治理', text: '业务方说「这个指标不能信」，你如何重建数据信任？', hint: '口径对齐、血缘透明、校验机制、口径文档化。', keywords: ['口径', '信任', '血缘', '校验', '文档', '指标', '对齐'] },
    ],
    stress: [
      { category: '观点冲突', text: '你的分析和业务方直觉相反，业务方坚持自己是对的，怎么办？', hint: '尊重直觉，回到数据与实验，设计小范围验证。', keywords: ['数据', '直觉', '验证', '实验', '沟通', '证据', '业务'] },
      { category: '口径压力', text: '老板马上要一个数字，但数据口径还没对齐，你给不给？', hint: '给区间与假设，明确标注口径与风险，随后补准确值。', keywords: ['口径', '假设', '区间', '风险', '标注', '同步', '数据'] },
      { category: '价值反思', text: '你做的看板上线三个月几乎没人用，你怎么看？', hint: '反思需求真实性、触达方式与使用路径，主动访谈用户。', keywords: ['看板', '使用', '需求', '访谈', '路径', '改进', '用户'] },
      { category: '指标陷阱', text: '你的模型准确率 95%，但业务说没用，问题出在哪？', hint: '准确率陷阱、样本不平衡、业务指标对齐、结果可操作性。', keywords: ['准确率', '样本', '业务', '指标', '可操作', '陷阱', '场景'] },
      { category: '价值选择', text: '如果只能留一个指标评估你的工作，你选哪个？为什么？', hint: '与业务价值直接挂钩，可解释、可行动。', keywords: ['指标', '业务', '价值', '可解释', '行动', '选择', '结果'] },
    ],
  },
  operation: {
    basic: [
      { category: '活动运营', text: '一次完整的活动策划包含哪些环节？', hint: '目标、人群、机制、节奏、资源、复盘。', keywords: ['目标', '人群', '机制', '节奏', '资源', '复盘', '活动'] },
      { category: '效果评估', text: '如何衡量一场活动是否成功？', hint: '目标达成、ROI、参与率、转化率、留存与成本。', keywords: ['目标', 'ROI', '转化', '留存', '成本', '数据', '参与'] },
      { category: '用户运营', text: '什么是用户分层运营？请举例说明。', hint: '新用户、活跃、沉睡、流失；RFM 模型与差异化触达。', keywords: ['分层', '新用户', '沉睡', 'RFM', '触达', '差异化', '流失'] },
      { category: '内容运营', text: '内容运营的核心工作是什么？', hint: '选题、生产、分发、互动、数据迭代。', keywords: ['选题', '生产', '分发', '互动', '数据', '内容', '用户'] },
      { category: '增长认知', text: '你如何理解「增长黑客」？', hint: '数据驱动、快速实验、低成本渠道、漏斗优化。', keywords: ['增长', '数据', '实验', '低成本', '漏斗', '优化', '渠道'] },
    ],
    advanced: [
      { category: '活动策划', text: '预算只有 5 万，目标新增 1 万用户，你会怎么设计活动？', hint: '目标拆解、渠道组合、裂变机制、成本测算、风险预案。', keywords: ['预算', '渠道', '裂变', '成本', '拉新', '风控', '测算', '机制'] },
      { category: '增长诊断', text: '用户增长率很高但留存很低，你如何排查？', hint: '渠道质量、新手引导、核心功能触达、产品体验。', keywords: ['增长', '留存', '渠道', '新手', '引导', '体验', '触达'] },
      { category: '会员体系', text: '如何设计一套会员成长体系？', hint: '等级、权益、任务、积分，并考虑成本与节奏。', keywords: ['会员', '等级', '权益', '积分', '任务', '成本', '用户'] },
      { category: '投放优化', text: '你会如何用数据优化一次投放？', hint: '转化漏斗、素材 A/B、人群包、出价策略与归因。', keywords: ['投放', '漏斗', '素材', 'A/B', '人群', '归因', '出价'] },
      { category: '舆情处理', text: '社区出现负面舆情，运营该怎么处理？', hint: '响应时效、事实核查、分级处理、沟通与复盘。', keywords: ['舆情', '响应', '核查', '分级', '沟通', '复盘', '用户'] },
    ],
    stress: [
      { category: '应急处理', text: '活动上线当天数据远低于预期，老板问你怎么办？', hint: '先止损，查链路、渠道、机制，再给补救方案和时间表。', keywords: ['止损', '链路', '渠道', '机制', '补救', '方案', '排查'] },
      { category: '口径质疑', text: '你说渠道 ROI 高，财务说算下来是亏的，你怎么解释？', hint: '对齐口径与归因周期，区分直接价值与间接价值。', keywords: ['ROI', '口径', '归因', '财务', '价值', '周期', '数据'] },
      { category: '资源约束', text: '零预算做一场刷屏活动，你会怎么做？', hint: '借势热点、UGC 激励、社交机制、内容钩子、资源置换。', keywords: ['零预算', '借势', 'UGC', '社交', '内容', '置换', '传播'] },
      { category: '失败复盘', text: '你做过的活动里效果最差的一次是什么？学到了什么？', hint: '真实复盘，讲清原因与机制改进，不找借口。', keywords: ['效果', '复盘', '原因', '改进', '学习', '机制', '数据'] },
      { category: '岗位理解', text: '你觉得运营和产品、市场最大的区别是什么？', hint: '目标与抓手不同，强调协同与共同结果。', keywords: ['运营', '产品', '市场', '协同', '目标', '区别', '用户'] },
    ],
  },
};

function findPosition(id) {
  for (let i = 0; i < POSITIONS.length; i += 1) {
    if (POSITIONS[i].id === id) return POSITIONS[i];
  }
  return null;
}

function findDifficulty(id) {
  for (let i = 0; i < DIFFICULTIES.length; i += 1) {
    if (DIFFICULTIES[i].id === id) return DIFFICULTIES[i];
  }
  return null;
}

function findGroup(id) {
  for (let i = 0; i < POSITION_GROUPS.length; i += 1) {
    if (POSITION_GROUPS[i].id === id) return POSITION_GROUPS[i];
  }
  return null;
}

function findChild(groupId, childId) {
  const group = findGroup(groupId);
  if (!group) return null;
  for (let i = 0; i < group.children.length; i += 1) {
    if (group.children[i].id === childId) return group.children[i];
  }
  return null;
}

function getQuestions(positionId, difficultyId) {
  const group = QUESTION_BANK[positionId] && QUESTION_BANK[positionId][difficultyId];
  if (!group || !group.length) return [];
  const numbered = group.map(function (item, index) {
    return {
      number: index + 1,
      category: item.category,
      text: item.text,
      hint: item.hint,
      keywords: item.keywords,
    };
  });
  // 按日期轮换起点，让每天练习的题目顺序略有不同
  const offset = new Date().getDate() % numbered.length;
  return numbered.slice(offset).concat(numbered.slice(0, offset));
}

window.AppData.bank = {
  POSITIONS: POSITIONS,
  POSITION_GROUPS: POSITION_GROUPS,
  DIFFICULTIES: DIFFICULTIES,
  findPosition: findPosition,
  findDifficulty: findDifficulty,
  findGroup: findGroup,
  findChild: findChild,
  getQuestions: getQuestions,
};


// ===== ai-engine =====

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

window.AppData.ai = {
  evaluateAnswer: evaluateAnswer,
  generateReport: generateReport,
  formatDuration: formatDuration,
  formatDate: formatDate,
  generateFollowUp: generateFollowUp,
};


// ===== history-store =====

// 面试记录本地存储层：所有方法不抛异常，返回统一结构，便于后续替换为云端数据层。

const STORAGE_KEY = 'ai_interview_history_v1';
const MAX_RECORDS = 30;

function list() {
  try {
    const value = wx.getStorageSync(STORAGE_KEY);
    return Array.isArray(value) ? value : [];
  } catch (error) {
    return [];
  }
}

function add(record) {
  try {
    const records = list();
    records.unshift(record);
    wx.setStorageSync(STORAGE_KEY, records.slice(0, MAX_RECORDS));
    return { data: record, error: null };
  } catch (error) {
    return { data: null, error: 'CLIENT_EXCEPTION' };
  }
}

function get(id) {
  const records = list();
  for (let i = 0; i < records.length; i += 1) {
    if (records[i].id === id) return records[i];
  }
  return null;
}

function remove(id) {
  try {
    const records = list().filter(function (item) {
      return item.id !== id;
    });
    wx.setStorageSync(STORAGE_KEY, records);
    return { data: records.length, error: null };
  } catch (error) {
    return { data: null, error: 'CLIENT_EXCEPTION' };
  }
}

function clear() {
  try {
    wx.removeStorageSync(STORAGE_KEY);
    return { error: null };
  } catch (error) {
    return { error: 'CLIENT_EXCEPTION' };
  }
}

function stats() {
  const records = list();
  if (!records.length) return { count: 0, best: 0, average: 0 };
  let sum = 0;
  let best = 0;
  for (let i = 0; i < records.length; i += 1) {
    const score = Number(records[i].totalScore) || 0;
    sum += score;
    if (score > best) best = score;
  }
  return { count: records.length, best: best, average: Math.round(sum / records.length) };
}

window.AppData.store = {
  list: list,
  add: add,
  get: get,
  remove: remove,
  clear: clear,
  stats: stats,
};
