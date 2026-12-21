// 本文件由 preview/sync-data.js 自动生成，请勿手动修改。
// 数据源：ai-interview-miniprogram/utils/*
// 生成时间：2026-12-21T15:49:54.533Z
window.AppData = window.AppData || {};
window.AppData.positions = {"groups":[{"id":"tech","name":"技术研发","icon":"</>","color":"#EEF2FF","accent":"#4F46E5","children":[{"id":"fe","name":"前端开发工程师","bank":"frontend"},{"id":"web","name":"Web 前端工程师","bank":"frontend"},{"id":"mini","name":"小程序工程师","bank":"frontend"},{"id":"full","name":"全栈工程师（前端向）","bank":"frontend"}]},{"id":"product","name":"产品设计","icon":"◈","color":"#EFF6FF","accent":"#2563EB","children":[{"id":"pm","name":"产品经理","bank":"product"},{"id":"gpm","name":"增长产品经理","bank":"product"},{"id":"bpm","name":"B 端产品经理","bank":"product"},{"id":"ur","name":"用户研究员","bank":"product"}]},{"id":"data","name":"数据智能","icon":"▤","color":"#ECFEFF","accent":"#0891B2","children":[{"id":"da","name":"数据分析师","bank":"data"},{"id":"ba","name":"商业分析师","bank":"data"},{"id":"bi","name":"BI 工程师","bank":"data"},{"id":"do","name":"数据运营","bank":"data"}]},{"id":"operation","name":"市场运营","icon":"✦","color":"#FEF3EC","accent":"#EA580C","children":[{"id":"op","name":"运营策划","bank":"operation"},{"id":"uo","name":"用户运营","bank":"operation"},{"id":"co","name":"内容运营","bank":"operation"},{"id":"go","name":"增长运营","bank":"operation"}]}]};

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
// 数据源为 utils/positions.json，可在本地管理后台增删改；
// 每个具体岗位的 bank 字段指向现有题库 key，保证出题匹配。
const POSITION_GROUPS = [{"id":"tech","name":"技术研发","icon":"</>","color":"#EEF2FF","accent":"#4F46E5","children":[{"id":"fe","name":"前端开发工程师","bank":"frontend"},{"id":"web","name":"Web 前端工程师","bank":"frontend"},{"id":"mini","name":"小程序工程师","bank":"frontend"},{"id":"full","name":"全栈工程师（前端向）","bank":"frontend"}]},{"id":"product","name":"产品设计","icon":"◈","color":"#EFF6FF","accent":"#2563EB","children":[{"id":"pm","name":"产品经理","bank":"product"},{"id":"gpm","name":"增长产品经理","bank":"product"},{"id":"bpm","name":"B 端产品经理","bank":"product"},{"id":"ur","name":"用户研究员","bank":"product"}]},{"id":"data","name":"数据智能","icon":"▤","color":"#ECFEFF","accent":"#0891B2","children":[{"id":"da","name":"数据分析师","bank":"data"},{"id":"ba","name":"商业分析师","bank":"data"},{"id":"bi","name":"BI 工程师","bank":"data"},{"id":"do","name":"数据运营","bank":"data"}]},{"id":"operation","name":"市场运营","icon":"✦","color":"#FEF3EC","accent":"#EA580C","children":[{"id":"op","name":"运营策划","bank":"operation"},{"id":"uo","name":"用户运营","bank":"operation"},{"id":"co","name":"内容运营","bank":"operation"},{"id":"go","name":"增长运营","bank":"operation"}]}];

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


// ===== resume-parser =====

// 简历识别解析层
// 数据源头。支持两种模式：
//   1) 真实识别：由外部注入 recognize(imageSource, callback)，调用云端视觉大模型读图。
//   2) mock 降级：未注入识别器时返回样例数据，仅供无云网络时演示交互。

var SECTION_DEFS = [
  {
    key: 'basic', title: '基本信息', icon: '基',
    fields: [
      { key: 'name', label: '姓名', type: 'text', placeholder: '请输入姓名' },
      { key: 'gender', label: '性别', type: 'picker', options: 'GENDER_OPTIONS' },
      { key: 'age', label: '年龄', type: 'number', placeholder: '请输入年龄' },
      { key: 'phone', label: '手机', type: 'text', placeholder: '请输入手机号' },
      { key: 'email', label: '邮箱', type: 'text', placeholder: '请输入邮箱' },
    ],
  },
  {
    key: 'education', title: '教育背景', icon: '教',
    fields: [
      { key: 'education', label: '学历', type: 'picker', options: 'EDUCATION_OPTIONS' },
      { key: 'experienceYears', label: '工作年限', type: 'text', placeholder: '如 3年' },
      { key: 'school', label: '学校', type: 'text', placeholder: '请输入学校' },
      { key: 'major', label: '专业', type: 'text', placeholder: '请输入专业' },
    ],
  },
  {
    key: 'intention', title: '求职意向', icon: '求',
    fields: [
      { key: 'targetPosition', label: '期望岗位', type: 'text', placeholder: '请输入期望岗位' },
    ],
  },
  {
    key: 'experience', title: '个人经历', icon: '历',
    fields: [
      { key: 'summary', label: '个人简介', type: 'textarea', placeholder: '简单介绍自己' },
      { key: 'projects', label: '项目经历', type: 'textarea', placeholder: '列出代表性项目' },
    ],
  },
  {
    key: 'skills', title: '技能标签', icon: '技',
    fields: [
      { key: 'skills', label: '技能（可多选）', type: 'tags', options: 'SKILL_OPTIONS' },
    ],
  },
];

var SKILL_OPTIONS = [
  'JavaScript', 'TypeScript', 'Vue', 'React', 'Node.js', 'Python',
  'Java', '产品策划', '数据分析', '项目管理', 'UI 设计', '用户研究',
  '内容运营', '增长运营', '机器学习', 'CUDA',
];

var GENDER_OPTIONS = ['男', '女'];
var EDUCATION_OPTIONS = ['大专', '本科', '硕士', '博士', '其他'];

var MOCK_PROFILE = {
  name: '张明',
  gender: '男',
  age: '28',
  phone: '138****6201',
  email: 'zhangming@example.com',
  education: '本科',
  school: '华南理工大学',
  major: '计算机科学与技术',
  experienceYears: '5年',
  targetPosition: '前端开发工程师',
  summary: '5 年前端开发经验，熟悉企业级 B 端产品与中台系统建设，主导过多个从 0 到 1 的项目落地。注重工程化与用户体验，具备跨团队沟通与推动能力。',
  projects: '1. 企业协作中台：负责前端架构与组件体系建设，交付 30+ 业务模块，首屏性能提升 40%。\n2. 数据可视化平台：基于 React + ECharts 搭建实时看板，支撑日均 10 万次访问。',
  skills: ['JavaScript', 'Vue', 'React', 'TypeScript', 'Node.js'],
};

var PROFILE_KEYS = [
  'name', 'gender', 'age', 'phone', 'email', 'education', 'school',
  'major', 'experienceYears', 'targetPosition', 'summary', 'projects',
];

var OPTION_MAP = {
  GENDER_OPTIONS: GENDER_OPTIONS,
  EDUCATION_OPTIONS: EDUCATION_OPTIONS,
  SKILL_OPTIONS: SKILL_OPTIONS,
};

function resolveOptions(key) {
  return OPTION_MAP[key] || [];
}

function hasValue(v) {
  if (Array.isArray(v)) return v.length > 0;
  if (v === undefined || v === null) return false;
  return String(v).trim() !== '';
}

// 按 profile 生成板块列表。
// 优先使用 AI 识别出的真实大项（profile.sections），旧的扁平字段数据回退到固定板块。
function buildSections(profile) {
  if (!profile) return [];

  // 优先：真实大项（AI 按简历原文提取的 title + items）
  if (Array.isArray(profile.sections) && profile.sections.length) {
    return profile.sections.map(function (sec, idx) {
      var title = String(sec.title || '').trim();
      var items = Array.isArray(sec.items) ? sec.items : [];
      // summary 取前两条要点，超长截断
      var summaryParts = items.slice(0, 2).map(function (v) {
        var s = String(v);
        return s.length > 22 ? s.slice(0, 22) + '…' : s;
      });
      return {
        key: 'sec_' + idx,          // 真实大项用 sec_ 前缀，编辑页据此区分
        type: 'real',
        title: title,
        icon: title.charAt(0) || '项',
        count: items.length,
        custom: !!sec.custom,       // 用户新增的自定义大项
        summary: summaryParts.join(' · ') + (items.length > 2 ? ' …' : ''),
      };
    });
  }

  // 回退：旧扁平字段数据（历史存档 / 手动填写）
  var sections = [];
  SECTION_DEFS.forEach(function (def) {
    var present = def.fields.filter(function (f) { return hasValue(profile[f.key]); });
    if (!present.length) return;
    var summaryParts = present.slice(0, 3).map(function (f) {
      var v = profile[f.key];
      if (Array.isArray(v)) return v.slice(0, 2).join(' · ');
      var s = String(v);
      return s.length > 14 ? s.slice(0, 14) + '…' : s;
    });
    sections.push({
      key: def.key,
      type: 'legacy',
      title: def.title,
      icon: def.icon,
      count: present.length,
      summary: summaryParts.join(' · ') + (present.length > 3 || summaryParts.length < present.length ? ' …' : ''),
    });
  });
  return sections;
}

// 识别结果质量校验：避免只提到一个空标题（如 "Personal resume"）就当成功。
// 真实简历至少有一个大项且含实质内容；空大项/极少内容视为质量不达标。
function isProfileUsable(profile) {
  if (!profile || !Array.isArray(profile.sections) || !profile.sections.length) return false;
  var totalItems = 0;
  var totalChars = 0;
  profile.sections.forEach(function (s) {
    var items = Array.isArray(s.items) ? s.items : [];
    totalItems += items.length;
    items.forEach(function (it) { totalChars += String(it || '').length; });
  });
  if (totalItems < 1 || totalChars < 20) return false;
  if (profile.sections.length === 1 && totalChars < 30) return false;
  return true;
}

// 编辑页读取某个板块的原始内容（真实大项返回 title+items；旧板块返回字段定义+值）
// 用户可新增的自定义大项上限
var MAX_CUSTOM_SECTIONS = 3;

// 统计 profile 中用户新增的自定义大项数量
function countCustomSections(profile) {
  if (!profile || !Array.isArray(profile.sections)) return 0;
  return profile.sections.filter(function (s) { return s && s.custom; }).length;
}

// 新增模式：key === 'new' 时返回一个空的 real 大项，index=-1 表示追加
function getSectionForEdit(profile, key) {
  if (!profile || !key) return null;
  if (key === 'new') {
    return { type: 'real', index: -1, title: '新增自定义大项', items: [] };
  }
  if (key.indexOf('sec_') === 0) {
    var idx = parseInt(key.slice(4), 10);
    var sec = (profile.sections || [])[idx];
    if (!sec) return null;
    return {
      type: 'real',
      index: idx,
      title: sec.title,
      items: (sec.items || []).slice(),
      custom: !!sec.custom,
    };
  }
  var def = SECTION_DEFS.find(function (d) { return d.key === key; });
  if (!def) return null;
  return { type: 'legacy', def: def };
}

// ---------- 真实识别：云端视觉模型 ----------

// 视觉模型 system prompt。要求严格按图提取，字段缺失留空，不编造。
var RESUME_SYSTEM_PROMPT = [
  '你是一个严谨的简历结构提取助手。用户会给你一张简历图片（照片或截图）。',
  '',
  '【最重要】按简历里真实出现的"大项标题"逐块提取，不要套用固定字段模板。',
  '请先通读整张图，识别这份简历实际划分成哪几个大项（例如：基本信息 / 教育背景 / 实习经历 / 项目经历 / 技能特长 / 自我评价 / 荣誉奖项 等，以图片真实标题为准）。',
  '然后把每个大项下面的描述内容原样提取出来。简历里有几个大项就输出几个，不多不少；标题必须用图片上的原文，不要改写、不要翻译、不要编造不存在的大项。',
  '',
  '输出一个 JSON 对象，只包含两个顶层字段：',
  '{',
  '  "sections": [',
  '    { "title": "大项标题原文", "items": ["该大项下的描述1", "描述2"] },',
  '    ...',
  '  ],',
  '  "profile": { "name": "...", "skills": ["..."] }',
  '}',
  '说明：',
  '- sections 是核心：每个大项一个对象，title 用图片上真实的大项名称；items 是该大项下面的描述要点数组，尽量保留原文和时间/数字，一行/一条为一个元素。',
  '- 只有大项标题没有细项时，把标题下的整段文字作为 items 的一个元素。',
  '- profile 只放两个兼容字段：name（姓名，认不出填空字符串）、skills（技能数组，认不出填空数组）。',
  '- 绝对不要编造图片上不存在的内容；某项认不清就少写，不要猜。',
  '只输出纯 JSON 对象本身，不要任何解释、注释或 Markdown 代码块标记。',
].join('\n');

var RESUME_USER_PROMPT = '请按图片里真实的大项标题分块提取，输出 JSON。';

// 文本版 system prompt：PDF 走文字提取后，用文本模型结构化。
// 输出字段与图片版完全一致，保证两条链路结果格式统一。
var RESUME_TEXT_SYSTEM_PROMPT = [
  '你是一个严谨的简历结构提取助手。用户会给你一段从简历文件（PDF/Word/文本）中提取出来的纯文字。',
  '',
  '【最重要】按简历里真实出现的"大项标题"逐块提取，不要套用固定字段模板。',
  '请先通读这段文字，识别这份简历实际划分成哪几个大项（例如：基本信息 / 教育背景 / 实习经历 / 项目经历 / 技能特长 / 自我评价 / 荣誉奖项 等，以原文真实标题为准）。',
  '然后把每个大项下面的描述内容原样提取出来。简历里有几个大项就输出几个，不多不少；标题必须用原文，不要改写、不要编造不存在的大项。',
  '',
  '输出一个 JSON 对象，只包含两个顶层字段：',
  '{',
  '  "sections": [',
  '    { "title": "大项标题原文", "items": ["该大项下的描述1", "描述2"] },',
  '    ...',
  '  ],',
  '  "profile": { "name": "...", "skills": ["..."] }',
  '}',
  '说明：',
  '- sections 是核心：每个大项一个对象，title 用原文里真实的大项名称；items 是该大项下面的描述要点数组，尽量保留原文和时间/数字。',
  '- 只有大项标题没有细项时，把标题下的整段文字作为 items 的一个元素。',
  '- profile 只放两个兼容字段：name（姓名，认不出填空字符串）、skills（技能数组，认不出填空数组）。',
  '- 绝对不要编造原文里不存在的内容；某项认不清就少写，不要猜。',
  '输出格式与图片识别完全一致。只输出纯 JSON 对象本身，不要任何解释、注释或 Markdown 代码块标记。',
].join('\n');

var RESUME_TEXT_USER_PREFIX = '请按下面文字里真实的大项标题分块提取，只输出 JSON：\n';

// 把模型返回的文本解析成 profile（容错：去代码块标记、多余文字、中文引号）。
// 新格式：{ sections:[{title,items}], profile:{name,skills} }
// 旧格式：{ name, gender, ... } 扁平字段（兼容历史存档与旧模型输出）
function parseResumeText(text) {
  var raw = String(text || '').trim();
  raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  var start = raw.indexOf('{');
  var end = raw.lastIndexOf('}');
  if (start >= 0 && end > start) raw = raw.slice(start, end + 1);

  var obj;
  try {
    obj = JSON.parse(raw);
  } catch (e) {
    // 中文引号容错
    try {
      obj = JSON.parse(raw.replace(/[“”]/g, '"').replace(/[‘’]/g, "'"));
    } catch (e2) {
      return null;
    }
  }

  // ---------- 真实大项（核心结构） ----------
  var sections = [];
  var srcSections = obj.sections;
  if (Array.isArray(srcSections)) {
    srcSections.forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      var title = String(s.title == null ? '' : s.title).trim();
      if (!title) return;
      var items = [];
      var srcItems = s.items;
      if (Array.isArray(srcItems)) {
        srcItems.forEach(function (it) {
          var v = Array.isArray(it) ? it.join(' ') : String(it == null ? '' : it).trim();
          if (v) items.push(v);
        });
      } else if (srcItems != null && String(srcItems).trim()) {
        items.push(String(srcItems).trim());
      }
      sections.push({ title: title, items: items });
    });
  }

  // ---------- 扁平字段（兼容：实战面试 / 存档 / 旧数据） ----------
  var flat = (obj.profile && typeof obj.profile === 'object') ? obj.profile : obj;
  var profile = {};
  PROFILE_KEYS.forEach(function (k) {
    var v = flat[k];
    if (v === undefined || v === null) { profile[k] = ''; return; }
    profile[k] = String(v).trim();
  });
  var skills = flat.skills;
  if (Array.isArray(skills)) {
    profile.skills = skills.map(function (s) { return String(s).trim(); }).filter(Boolean);
  } else {
    profile.skills = [];
  }

  profile.sections = sections;
  return profile;
}

// 识别器注入点：由小程序/H5 端注入云端调用实现。
// recognize(imageSource, callback)，imageSource = { type:'base64', data } 或 { type:'url', data }
var recognizer = null;
// 文本识别器：PDF 等文档提取文字后，交给文本模型结构化。
// textRecognizer(text, callback)，callback(err, jsonText)
var textRecognizer = null;
function setRecognizer(fn) { recognizer = fn || null; }
function setTextRecognizer(fn) { textRecognizer = fn || null; }
function hasRecognizer() { return typeof recognizer === 'function'; }
function hasTextRecognizer() { return typeof textRecognizer === 'function'; }

// callback(err, profile, meta)
// meta.isReal = true 表示来自真实识别；false 表示 mock 降级。
function parseResume(draft, callback) {
  if (!draft) {
    setTimeout(function () { callback(new Error('简历文件不可用')); }, 200);
    return;
  }

  // 文字链路：PDF/文档已提取出文字，走文本模型结构化。
  // 输出 profile 结构与图片链路完全一致，下游页面无需区分。
  if (draft.text && String(draft.text).trim()) {
    if (!hasTextRecognizer()) {
      callback(new Error('文字识别服务未就绪'));
      return;
    }
    textRecognizer(String(draft.text), function (err, jsonText) {
      if (err) { callback(err); return; }
      var profile = parseResumeText(jsonText);
      if (!profile) { callback(new Error('识别结果格式异常')); return; }
      callback(null, profile, { isReal: true, source: 'text' });
    });
    return;
  }

  if (hasRecognizer()) {
    // 真实识别：把草稿转成识别器需要的图片源
    var source;
    if (Array.isArray(draft.images) && draft.images.length) {
      // 图片型 PDF 渲染出的多页图片
      source = { type: 'images', data: draft.images };
    } else if (draft.base64) {
      source = { type: 'base64', data: draft.base64, mime: draft.mime || 'image/jpeg' };
    } else if (draft.path || draft.url) {
      source = { type: (draft.path ? 'path' : 'url'), data: draft.path || draft.url };
    } else {
      callback(new Error('简历图片数据不可用'));
      return;
    }
    recognizer(source, function (err, text) {
      if (err) { callback(err); return; }
      var profile = parseResumeText(text);
      if (!profile) { callback(new Error('识别结果格式异常')); return; }
      callback(null, profile, { isReal: true, source: 'image' });
    });
    return;
  }

  // mock 降级：无云识别器时使用（本地演示）
  setTimeout(function () {
    var profile = {};
    Object.keys(MOCK_PROFILE).forEach(function (key) {
      var value = MOCK_PROFILE[key];
      profile[key] = Array.isArray(value) ? value.slice() : value;
    });
    callback(null, profile, { isReal: false });
  }, 1200);
}

function emptyProfile() {
  var profile = {};
  PROFILE_KEYS.forEach(function (k) { profile[k] = ''; });
  profile.skills = [];
  return profile;
}

window.AppData.resumeParser = {
  parseResume: parseResume,
  parseResumeText: parseResumeText,
  setRecognizer: setRecognizer,
  setTextRecognizer: setTextRecognizer,
  hasRecognizer: hasRecognizer,
  hasTextRecognizer: hasTextRecognizer,
  RESUME_SYSTEM_PROMPT: RESUME_SYSTEM_PROMPT,
  RESUME_USER_PROMPT: RESUME_USER_PROMPT,
  RESUME_TEXT_SYSTEM_PROMPT: RESUME_TEXT_SYSTEM_PROMPT,
  RESUME_TEXT_USER_PREFIX: RESUME_TEXT_USER_PREFIX,
  emptyProfile: emptyProfile,
  buildSections: buildSections,
  isProfileUsable: isProfileUsable,
  MAX_CUSTOM_SECTIONS: MAX_CUSTOM_SECTIONS,
  countCustomSections: countCustomSections,
  getSectionForEdit: getSectionForEdit,
  hasValue: hasValue,
  resolveOptions: resolveOptions,
  SECTION_DEFS: SECTION_DEFS,
  MOCK_PROFILE: MOCK_PROFILE,
  SKILL_OPTIONS: SKILL_OPTIONS,
  GENDER_OPTIONS: GENDER_OPTIONS,
  EDUCATION_OPTIONS: EDUCATION_OPTIONS,
};


// ===== practical-engine =====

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

window.AppData.practicalEngine = {
  PRACTICAL_MODEL: PRACTICAL_MODEL,
  setChat: setChat,
  hasChat: hasChat,
  planInterview: planInterview,
  followUp: followUp,
  evaluate: evaluate,
  profileToText: profileToText,
  buildPlanPrompt: buildPlanPrompt,
};


// ===== resume-store =====

// 简历本地存档：用户确认使用的简历保存在本机，下次进入准备页可直接复用，无需重复上传。
// 小程序端用 wx.setStorageSync，H5 预览端用同结构 localStorage（见 preview/sync-data.js 的 wx 垫片）。
// 两端共用本模块，数据结构保持一致。

var KEY = 'savedResume';

function nowText() {
  var d = new Date();
  function p(n) { return n < 10 ? '0' + n : '' + n; }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
    + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

// 读取已保存简历；无记录或结构异常返回 null
function load() {
  try {
    var raw = wx.getStorageSync(KEY);
    if (!raw) return null;
    if (typeof raw === 'string') raw = JSON.parse(raw);
    if (!raw || !raw.profile) return null;
    return raw;
  } catch (e) {
    return null;
  }
}

// 保存：record 结构 { profile, draft, fileName, fileKind, confirmedAt, sections }
function save(record) {
  try {
    wx.setStorageSync(KEY, record);
    return true;
  } catch (e) {
    return false;
  }
}

function clear() {
  try {
    wx.removeStorageSync(KEY);
    return true;
  } catch (e) {
    return false;
  }
}

// 由资料页的 profile + draft 构造存档记录
function buildRecord(profile, draft) {
  profile = profile || {};
  draft = draft || {};
  var name = (profile.name || '').trim() || '我的简历';
  var displayName = draft.displayName || draft.name || (name + '的简历');
  return {
    profile: profile,
    draft: {
      kind: draft.kind || 'image',
      name: draft.name || displayName,
      displayName: displayName,
      path: draft.path || '',
      url: draft.url || '',
      imagePath: draft.imagePath || profile.imagePath || '',
      remark: (profile.summary || '').slice(0, 200),
      tags: (profile.skills || []).slice(),
      confirmed: true,
    },
    fileName: draft.name || displayName,
    fileKind: draft.kind || 'image',
    displayName: displayName,
    confirmedAt: nowText(),
    sections: 0,
  };
}

function sectionCount(record) {
  if (!record) return 0;
  if (typeof record.sections === 'number') return record.sections;
  try {
    var parser = require('./resume-parser.js');
    return parser.buildSections(record.profile || {}).length;
  } catch (e) {
    return 0;
  }
}

window.AppData.resumeStore = {
  KEY: KEY,
  load: load,
  save: save,
  clear: clear,
  buildRecord: buildRecord,
  sectionCount: sectionCount,
};


// ===== pdf-text =====

// PDF / 文档文字提取层（两端同源）。
// 云端 LLM 不支持 PDF 输入，所以 PDF 先在本地提取文字，再走文本模型结构化。
// 具体提取实现由小程序端 / H5 端各自注入，本模块只做统一调度与降级。

var extractor = null;

// injector: function(source, cb)  source = { path, url, base64, mime, name }
//                                 cb(err, text)
function setExtractor(fn) { extractor = fn || null; }
function hasExtractor() { return typeof extractor === 'function'; }

function extractText(source, cb) {
  if (!source) { cb(new Error('文件不可用')); return; }
  if (!hasExtractor()) {
    cb(new Error('文档文字提取未就绪'));
    return;
  }
  extractor(source, function (err, text) {
    if (err) { cb(err); return; }
    if (!text || !String(text).trim()) {
      cb(new Error('未能提取到文字，建议改用截图上传'));
      return;
    }
    cb(null, String(text));
  });
}

window.AppData.pdfText = {
  setExtractor: setExtractor,
  hasExtractor: hasExtractor,
  extractText: extractText,
};
