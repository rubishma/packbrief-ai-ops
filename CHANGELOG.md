# 更新记录

## 2.3.1 · 2026-12-12

- 补齐 PB-01 的美国市场选品评审、两款本地模型的实测日志与两张社交广告海报、一支 16 秒竖屏短片。
- 经营总览新增运营作品集入口。可切换定价场景，试算首单库存占款，离线复核风险文案。
- 业务数据仍属模拟，外部零售观察、模型耗时和公开历史交易分别标注来源。

[在线体验](https://rubishma.github.io/packbrief-ai-ops/) · [全部提交](https://github.com/rubishma/packbrief-ai-ops/commits/main/) · [正式版本](https://github.com/rubishma/packbrief-ai-ops/releases)

项目在首两版交付时尚未启用 Git。2026-12-12 将两份已有快照分别与原始交付 ZIP 逐文件核对，再按先后顺序导入。提交时间记录导入时刻。后续改动直接在仓库跟踪。

## [v2.3.0](https://github.com/rubishma/packbrief-ai-ops/releases/tag/v2.3.0)　2026-12-12

[版本差异](https://github.com/rubishma/packbrief-ai-ops/compare/v2.2.0...v2.3.0) · [最终验收](case-study/validation-v23.md)

- **上线复盘**　分别登记送审、模拟执行和页面确认，按完整周核对咨询、广告、库存和转化。支持批次校验、待办、建议审批、周报与随机实验统计检查。
- **工具评测**　支持 10 组同题双稿导入和匿名顺序复核。周报模型只能重排既有行动，不能改数字。
- **公开数据验证**　复算 UCI Online Retail 的正向发票和跨境金额，以本机 Excel 和独立脚本交叉核对，公开仓库只保留衍生汇总。
- **最终打磨**　新增首页四条演示路径、复查提醒和跨页面校验。56 项自动化测试通过，增加可复跑的浏览器验收脚本。

## [v2.2.0](https://github.com/rubishma/packbrief-ai-ops/releases/tag/v2.2.0)　2026-12-12

[版本差异](https://github.com/rubishma/packbrief-ai-ops/compare/v2.1.0...v2.2.0) · [审核实操](case-study/studio-review.md) · [下一版方案](PLAN-v2.3.md)

- **英文上架稿**　支持两份预置稿、外部 JSON 粘贴和可选本机模型。按商品事实复核标题、五点、详情及三项属性。
- **素材和审批**　沿用概念图、两版场景副图与短片。锁定送审版本，支持按字段退回、前后差异、证据修订后重审和带文件指纹的模拟核准 ZIP。
- **执行与评测**　区分核准、人工模拟回执与到期复查。增加十组固定句子的盲评演练，不以样例推断实际模型效果。

## [v2.1.0](https://github.com/rubishma/packbrief-ai-ops/releases/tag/v2.1.0)　2026-12-12

[与 v2.0.0 对比](https://github.com/rubishma/packbrief-ai-ops/compare/v2.0.0...v2.1.0) · [调研与对账演示](case-study/market-review.md)

- **接收与核对**　新增六份合成模板、CSV / TSV / XLSX 导入预览、时区与归因检查、修订预警和单步回退。
- **每日复核**　按广告活动与日期检查差异，查询可回溯到原始行并创建复核任务。单独核对商品销售、期末可售库存及成本日期。
- **市场调研**　加入竞品变化、评论主题及原文复核、筛选 CSV 和全量简报。使用本机 Excel 与 Edge 核验 XLSX 浮点尾差。未接入真实卖家报表。

- 补充[岗位导向的生产化路线图](ROADMAP.md)、[单品运营工单](case-study/launch-ticket.md)和[数据接收与对账清单](case-study/reconciliation.md)。这些是后续验证方案，不计为已运行的功能。
- 首页加入在线演示、更新记录和版本比较入口。

## [v2.0.0](https://github.com/rubishma/packbrief-ai-ops/releases/tag/v2.0.0)　2026-12-12

[提交 b355c6e](https://github.com/rubishma/packbrief-ai-ops/commit/b355c6e5fe969ff4dd655a76f54c761ab4b1974e) · [对比 v1.0.0 与 v2.0.0](https://github.com/rubishma/packbrief-ai-ops/compare/v1.0.0...v2.0.0)

- **经营分析**　从一款商品扩展至三款，增加 28 天经营日报、自然订单、退款、广告费、单件成本和贡献利润。
- **日常执行**　增加广告分组诊断、保本点击成本、补货情景测算、标题审校和预警转任务。
- **审批与数据**　增加运营、主管、访客三个角色。支持日报整批预览、导入和回退，注明当前库存与送审批次。
- **运行方式**　保留静态演示，增加本机 Node.js 与 SQLite 服务、身份验证、事务记录、并发版本校验和 19 项测试。
- **已知边界**　店铺、广告和库存都是模拟数据。固定 SKU 与成本用于演练，生成接口通过替身测试，未验证真实模型效果。

## [v1.0.0](https://github.com/rubishma/packbrief-ai-ops/releases/tag/v1.0.0)　2026-12-12

[提交 57622ef](https://github.com/rubishma/packbrief-ai-ops/commit/57622ef3b3e3acc33aa656b0943a65bf2eee18a1)

- **市场调研**　对照三家品牌的公开页面，整理 18 个候选词及排除依据。没有将候选词称为平台热搜词。
- **内容制作**　展示两轮英文文案、五项商品事实、主副图和 15 秒短片，保留配件误解的修订记录。
- **单品复盘**　通过 14 天模拟广告数据拆解流量构成和组内转化变化，导出 Markdown 报告，提出单变量实验。