# PackBrief 2.1 ｜ 跨境电商 AI 运营工作台

[**在线体验工作台**](https://rubishma.github.io/packbrief-ai-ops/)　·　[版本更新记录](CHANGELOG.md)　·　[提交历史](https://github.com/rubishma/packbrief-ai-ops/commits/main/)　·　[V2.2 方案](NEXT.md)

[![运行测试](https://github.com/rubishma/packbrief-ai-ops/actions/workflows/test.yml/badge.svg)](https://github.com/rubishma/packbrief-ai-ops/actions/workflows/test.yml)　[下载已发布版本](https://github.com/rubishma/packbrief-ai-ops/releases)

## 先看一条花了 $210.28 却没有带来订单的查询

[**打开市场洞察**](https://rubishma.github.io/packbrief-ai-ops/#research)　·　[按案例实际操作](case-study/market-review.md)　·　[对比 2.0 与 2.1](https://github.com/rubishma/packbrief-ai-ops/compare/v2.0.0...v2.1.0)

美国站演练样本里，整体广告销售成本比（ACOS）为 **29.4%**。打开“查看证据”，可以看到买家搜索的是 `laptop sleeve`，触发它的是广泛匹配的 `electronics organizer`。运营需要先复核产品适配、归因窗口和其他查询的表现，再提出处理建议。

![搜索词查询、广告费分布与复核依据](case-study/market-v21.png)

| 可以实际操作的环节 | 能看到的依据 |
| --- | --- |
| 在“活动对账”核对三个广告活动，点开差额，再从搜索词建任务 | 13 组查询，5 组达到排查门槛。可追到原始行、投放目标、匹配方式及送审版本 |
| 在“店铺核对”点开 KIT-M | 成本在报告期中途变化，保留销售额，暂不计算扣成本后的金额 |
| 查看竞品价格变化与低星评论 | 保留日期、商品编号、来源和评论原文。主题由关键词规则初筛，需人工复读 |
| 切换主管，在“报表与模板”选择样例 | 六类 CSV、TSV、XLSX 文件预览、校验、整表替换与一次回退。可导出筛选 CSV 和全量简报 |

所有内置广告、库存及评论数据均为模拟，公开页面仅用于合成样本演练。独立报表不写入原有经营日报，不会修改真实广告或商品页面。

## 再看三款商品的经营表现

**店铺净销售额增长 19.7%，贡献利润只增长 0.8%。今天应该先处理什么？**

用三款旅行数码收纳包、28 天模拟日报和一条审批流程，展示如何从利润异常找到对应的广告分组，识别断货风险，再让运营和主管共同复核处理方案。

[经营简报](case-study/business.md)　·　[运营分析与实施手册](RUNBOOK.md)　·　[15 秒短片](docs/assets/packbrief.mp4)　·　[文案与素材决策](case-study/decisions.md)　·　[公开来源](SOURCES.md)

![经营总览，包含三个商品的净销售额、贡献利润、广告投放和库存覆盖](case-study/home-v2.png)

## 两种使用方式

| 使用场景 | 入口 | 数据保存 |
| --- | --- | --- |
| 面试演示、GitHub Pages | 解压 ZIP 后双击 `docs/index.html`。GitHub 网页内直接点击 HTML 只会显示源码 | 当前浏览器保存运营变更，右上角可切换演示角色。单品专题为独立沙盘 |
| 本机服务验证 | 使用 Node.js 24，Windows 双击 `Start-PackBrief.cmd`，或在仓库根目录运行 `node server/main.cjs` | 本机 SQLite，三个角色密码登录、服务端权限校验、版本冲突检查、事务写入与审计记录 |

默认服务地址为 <http://127.0.0.1:8787>。先启动服务，再在浏览器访问地址。终端显示每个角色的临时密码。保留终端，演示结束按 Ctrl+C 停止。密码在重启后重新生成，业务数据保留。运行应用和核心测试均不需要安装 npm 包。

## 三分钟看完一次处理过程

1. **看利润**　选“全部商品”和“近 14 天”。双层款有 48 单，净销售额 $1,517.54，扣掉变动成本和广告费后贡献为 −$154.25。点开商品查看费用。
2. **查流量**　在“广告诊断”里比较精准意图与泛词。双层款泛词 737 次点击仅带来 2 单。调节平均点击成本，检查按当前转化率估算的保本水平。
3. **处理断货风险**　迷你款近期日均 15 单，现货 24 件，常规交期 12 天。“补货测算”会给出建议数量、成本与提前断货提醒。将测算转成任务，填写处理意见。
4. **走完审批**　运营提交，主管退回或批准。打开“数据中心”核对操作顺序。主管还可导入[演练批次](docs/samples/scenario.csv)，确认差额并回退。
5. **检查 AI 产出**　在“AI 内容审校”中选择迷你款，试用风险样例，再恢复预置稿并核对事实。审核送审记录，查看 PB-01 的主副图与短片。

| 商品与库存 | 内容审校 |
| --- | --- |
| ![三款商品的补货预警与成本](case-study/goods-v2.png) | ![英文标题风险检查](case-study/content-v2.png) |

## 下一阶段的店铺试点

从一款商品开始，把真实报表核对、文案与素材验收、上线记录和效果复查连起来。以下为试点设计，尚未接入卖家后台。

- [运营路线图](ROADMAP.md) 将日常工作拆成报表接收、关键词决策、商品页审核、上线复查和 AI 工具评估。
- [单品运营工单](case-study/launch-ticket.md) 以包装误解为例，说明哪些信息必须先修正，哪些适合做单变量实验。
- [数据对账清单](case-study/reconciliation.md) 列出不同报表的统计粒度、典型异常和可立即演示的批次回退流程。

## 主案例与调研材料

- [经营日报模板](docs/samples/operations.csv)有 84 条记录。PB-01 最后 14 天的曝光、点击与广告订单逐日对齐原始专题。经营模块同时统计自然订单、退款及费用。
- [单品归因报告](case-study/report.md)解释为什么两组转化都没有下降，合计转化率仍然会降低。专题使用固定演练数据，不跟随店铺导入切换。
- [18 个候选关键词](docs/data/keywords.csv)、[两轮文案](prompts/listing.json)和[图片提示词](prompts/images.md)保留了调研、审核和视觉迭代的依据。
- [短片源码](tools/film.cjs)单独使用 Node.js、`@napi-rs/canvas` 和支持 libx264 的 FFmpeg。网页附带成片，运行网页无需这些制作工具。

## 技术验证

```sh
node --test tests/core.test.js tests/operations.test.js tests/api.test.js tests/research.test.js
```

测试覆盖跨活动与跨日抵消、回填窗口、时区、SKU 映射、成本有效期、金额和转化口径、零分母、导入约束、库存更新、审核退回、身份验证、并发写入、重启恢复和可选模型的接口替身。运行环境推荐 Node.js 24。较早版本可能打印 SQLite 实验性提示。

GitHub Pages 可从主分支 `/docs` 部署。GitHub Pages 仅运行浏览器版，不能运行 Node.js 或 SQLite。服务端代码、测试、制作工具与案例文档均在静态站点根目录之外。发布前请确认 `runtime/` 和账户信息未被打包。

## 项目边界

用于演示跨境电商运营的本机原型。商品、价格、广告、库存及成本均为模拟设定，未使用真实店铺凭证，不执行线上改价、采购、投放或上架。默认提供 AI 辅助制作的样例和可复核的规则检查。可选本地模型适配器需另行配置，不能用接口替身测试代替真实生成质量评估。详见[服务运行与正式接入条件](RUNBOOK.md)。