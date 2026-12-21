# 开源项目与现有仓库初步审查

> 审查日期：2026-12-22
> 范围：三个候选开源项目，以及本产品现有 GitHub 仓库的只读检查。
> 说明：本文件是初步静态审查，不等同于完整代码安全审计或本地运行验收。

## 1. 当前自有仓库状态

仓库：https://github.com/lhkc6604-del/ai-interview-miniprogram

检查结果：
- 仓库公开、默认分支为 main，当前连接具有读取和推送权限。
- 仓库并非空仓库，已有微信原生小程序代码，不应清空或覆盖。
- 根目录 README 描述的是本地演示版：4 个岗位、3 档难度、60 道本地题目、本地启发式评分、本地历史记录。
- README 明确标记真实大模型出题/追问/语音作答、云端保存和微信发布尚未完成。
- 仓库根目录存在 app.js、app.json、app.wxss、pages、utils 等小程序文件；另有一个嵌套的 ai-interview-miniprogram/ 目录，存在重复工程结构的迹象，后续需确认哪一份是主工程。
- README 中的旧演示实现与本次确定的“岗位能力模型 + AI动态提问”方向不同。应保留现有演示作为历史资产，不将其误认为新AI引擎已经完成。

本次处理：
- 仅新增 docs/AI_INTERVIEW_ENGINE_V1.md。
- 没有删除、覆盖或移动现有小程序文件。
- 本文档提交后续可作为 Web MVP 的架构基线。

## 2. 候选开源项目审查

### 2.1 ngoanpv/DeepInterview
仓库：https://github.com/ngoanpv/DeepInterview
架构文档：https://github.com/ngoanpv/DeepInterview/blob/main/docs/ARCHITECTURE.md
许可证：仓库提供 Apache-2.0 LICENSE。

值得借鉴：
- Prep / Live / Post 三阶段分离。
- 共享 InterviewContext / QuestionPlan 数据契约。
- 面试前进行简历、JD解析和问题计划生成；实时阶段只保留轻量推理，以降低语音轮次延迟。
- STT、LLM、TTS 通过 Provider Adapter 解耦。
- Mock-first 设计，允许无真实API密钥时运行流程测试。
- 结构化评分卡和报告。

不应照搬：
- 它的公司研究、学习教练、知识库、头像等功能超出首版MVP范围。
- 它仍有 community playbook/question-bank packs；本产品不需要照搬庞大题库。
- 其语音供应商和模型选择需根据中文效果、成本、部署区域重新评估。

复用建议：
- 可在遵守 Apache-2.0 条款、保留版权/许可/NOTICE并标注修改的前提下评估代码复用。
- 优先借鉴阶段划分、数据契约和适配器模式；是否直接引入代码需经过依赖和运行测试。

### 2.2 Pei-Cheng-Yu/Interviewer
仓库：https://github.com/Pei-Cheng-Yu/Interviewer
许可证检查：当前仓库根目录未发现 LICENSE 文件（GitHub LICENSE 路径返回 404）。

值得借鉴：
- FastAPI + LangGraph 的后端结构。
- Onboarding、Interviewer、Scoring、Hard Question 等职责分离。
- 面试会话和问答交互持久化。
- 后台评分与追问生成异步执行。
- PostgreSQL、迁移和 repository 层设计。

风险与建议：
- 未发现明确开源许可证，不能因为仓库公开就默认可以复制、修改或商用其代码。
- 当前仅作为架构与实现思路参考；除非作者另行明确授权，不复制其源码。

### 2.3 tsejavhaa/AI_Interviewer
仓库：https://github.com/tsejavhaa/AI_Interviewer
许可证检查：当前仓库根目录未发现 LICENSE 文件（GitHub LICENSE 路径返回 404）。

值得借鉴：
- 轻量Web前后端分离。
- 面试会话、历史记录和日志。
- 模型服务可替换的简单结构。

局限：
- 当前公开README显示项目偏轻量练习应用，不能据此认定已具备完整实时语音、专业岗位能力模型或可靠五维评分。
- 未发现明确许可证，暂不复制源码。

## 3. 初步技术取舍

| 领域 | 首选方向 | 原因 |
|---|---|---|
| 面试生命周期 | Prep / Live / Post | 隔离重推理与实时对话 |
| 数据契约 | InterviewContext / InterviewPlan / Evidence / Scorecard | 便于Web、小程序和后端共享 |
| AI工作流 | 先用明确状态机，必要处再用LangGraph | 避免为了使用框架而增加复杂度 |
| 模型接入 | Provider Adapter | 主模型、备用模型可替换 |
| 语音 | 先验证中文STT/TTS与端到端延迟 | 不在未测试前锁定供应商 |
| 数据库 | PostgreSQL | 支持会话、版本、报告等结构化数据 |
| 前端 | Web先行，后续独立实现微信原生客户端 | 复用API和业务契约，不强求复用页面代码 |

## 4. 必须先处理的仓库问题

1. 确认根目录小程序工程与 ai-interview-miniprogram/ 嵌套工程哪一个是正式主工程。
2. 盘点当前页面、utils、演示题库和报告逻辑，标注保留、弃用或迁移。
3. 不直接在现有小程序根目录混入未经验证的Web工程。
4. Web MVP 代码建议放在 apps/web，后端放在 backend；若后续项目体量显著扩大，再考虑拆分独立仓库。
5. 任何真实密钥、简历、用户录音或个人信息不得提交Git。

## 5. 下一步工作

1. 读取并核对现有小程序的关键文件，确认工程主目录和已有功能可复用部分。
2. 定义共享数据契约：Job、CompetencyModel、InterviewSession、InterviewPlan、QuestionSlot、Turn、Evidence、Scorecard、ReportSnapshot。
3. 建立文本模拟面试原型，先验证提问与追问决策。
4. 为偏题、短答、不知道、无经历、拒答、重复追问等情况建立测试用例。
5. 文本闭环稳定后，再接入语音。
