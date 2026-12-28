# PackBrief · 美国站电商运营复盘

[**打开交互演示**](https://rubishma.github.io/packbrief-ai-ops/showcase/)　·　[下载 Excel 运营报表](https://rubishma.github.io/packbrief-ai-ops/portfolio/PackBrief.xlsx)　·　[试做店铺交班](https://rubishma.github.io/packbrief-ai-ops/portfolio/desk.html)　·　[返回刘霏的 GitHub 主页](https://github.com/rubishma)

**净销售额涨了 19.7%，贡献利润只多了 12.08 美元。** 我用三款数码收纳包的 28 天模拟经营记录，对比前后两个 14 天的收入和成本。净销售额增加 1,196.39 美元，商品与履约成本增加 729.78 美元，广告费增加 454.53 美元。

| 发现 | 判断与下一步 | 原始依据 |
| --- | --- | --- |
| 双层款的广告匹配到 “laptop sleeve”，花费 210.28 美元，320 次点击，7 天内无归因订单 | 先查归因回填，再考虑排除这条搜索词，保留同组其他流量 | [搜索词明细](docs/samples/search.csv) · [活动对账](https://rubishma.github.io/packbrief-ai-ops/#research) |
| 迷你款现货 24 件，只够卖 1.6 天，常规交期 12 天 | 按安全库存估算需补 201 件。先确认 15 件在途货何时能到，再评估调拨或加急 | [库存测算](https://rubishma.github.io/packbrief-ai-ops/#goods) |
| 另取 30 笔订单，4 笔要催仓、2 笔要补号，1 笔刚到截止时间 | 暂缓催促刚到期的一笔。其余逐单跟进，导出交班记录 | [值班演练](https://rubishma.github.io/packbrief-ai-ops/portfolio/desk.html) · [核对规则](case-study/operations.md) |

[一页经营简报 PDF](docs/portfolio/brief.pdf)　·　[英文短片与海报](https://rubishma.github.io/packbrief-ai-ops/showcase/#film)　·　[试算跟价](https://rubishma.github.io/packbrief-ai-ops/showcase/#margin)　·　[四款竞品调研](case-study/us-selection.md)

商品、经营与订单均为模拟样本，未实际投放或发货。项目制作有 AI 辅助。[两款模型的文案测试](case-study/benchmark/README.md)在本机完成，另用 541,909 行英国网店公开交易核验统计方法。

## Excel 经营看板

[![美国站经营看板，点击查看交互作品集](docs/portfolio/board.png)](https://rubishma.github.io/packbrief-ai-ops/showcase/#reports)

工作簿含 84 行经营明细、13 组搜索词和可刷新的商品透视表。在「仓库回传」B33、C33 分别填入 OD002、SF826002，检查「发货核对」中待催仓数是否从 4 降至 3。修改经营明细后，用 Excel 的「全部刷新」更新透视表。

## 从单品到店铺的六个版本

[**逐版查看**](https://rubishma.github.io/packbrief-ai-ops/showcase/#history)　·　[版本更新记录](CHANGELOG.md)　·　[提交历史](https://github.com/rubishma/packbrief-ai-ops/commits/main/)　·　[下载已发布版本](https://github.com/rubishma/packbrief-ai-ops/releases)

- **v1.0.0 → v2.0.0**　从一款收纳包的英文上架文案和广告分析，扩展到三款商品的经营日报、库存和利润测算。
- **v2.1.0 → v2.2.0**　加入广告活动对账，再把英文文案按商品事实逐项审核，保留退回原因与修改记录。
- **v2.3.0 → v2.3.1**　跟踪改版后的售后咨询，同步检查价格和促销变化。补充选品、跟价试算及模型实测。
- **后续提交**　[重制商品素材](https://github.com/rubishma/packbrief-ai-ops/commit/2d0417d)后，增加了 [Excel 工作簿、订单核对及交班演练](https://github.com/rubishma/packbrief-ai-ops/commit/a8e97cb)。

前两版由原始交付快照补录，提交日期为导入时间。后续改动直接在 Git 中记录。

## 运营工作台

![经营总览与四个案例入口](case-study/home-v23.png)

[打开在线工作台](https://rubishma.github.io/packbrief-ai-ops/)

| 打开页面 | 带着一个问题操作 |
| --- | --- |
| [01　市场洞察](https://rubishma.github.io/packbrief-ai-ops/#research) | 电脑内胆包查询为什么触发收纳包广告？点开证据，找匹配方式和原始行 |
| [02　上架工作台](https://rubishma.github.io/packbrief-ai-ops/#studio) | 图片里的充电器随包附送吗？点击 F5，再试防水和赠品风险稿 |
| [03　上线复盘](https://rubishma.github.io/packbrief-ai-ops/#impact) | 咨询率下降就能说文案有效吗？核对去重工单、售价、促销和 [演练周报](case-study/week-v23.md) |
| [04　真实交易验证](https://rubishma.github.io/packbrief-ai-ops/#retail) | 荷兰客户两个月各有 15 张正向发票，金额为何下降 36.44%？核对单张金额和 [复算方法](case-study/validation-v23.md) |

## 配件咨询率从 5.65% 降至 2.17%，可以归功于改版吗？

暂时不能。模拟案例中，咨询订单从 7 / 124 降到 3 / 138，期间售价也从 $24.99 降到 $21.99，还有促销。先保留证据并安排下一周期复查。模拟送审、回执与页面可见分别记录，普通前后对比与随机实验分开处理。

![两个完整周的指标、日报、价格与干扰检查](case-study/impact-v23.png)

[完整业务验收](case-study/validation-v23.md)　·　[复盘导入格式](RUNBOOK.md)　·　[版本差异](https://github.com/rubishma/packbrief-ai-ops/compare/v2.2.0...v2.3.0)

## 图片里有充电器，买家会收到吗？

[**进入上架工作台**](https://rubishma.github.io/packbrief-ai-ops/#studio)　·　[跟做一次退回与重审](case-study/studio-review.md)　·　[对比 2.1 与 2.2](https://github.com/rubishma/packbrief-ai-ops/compare/v2.1.0...v2.2.0)

PB-01 只售一个空包。面对买家对配件的疑问，运营需要把包装依据同时落实到英文卖点、图片说明和视频尾帧。这个项目用一款概念样品模拟跨境商品从选词、AI 拟稿、人工核对到复审交付的过程。

![PB-01 英文商品页、场景图及逐项事实依据](case-study/studio-v22.png)

| 现场操作 | 验证内容 |
| --- | --- |
| 点开 F5，再看场景图和 15 秒短片 | 五项商品依据与十项英文内容、四份所选素材的关系 |
| 选择“生成与选稿”，保存风险示例 | 允许保留草稿，拦截无依据的防水和赠品承诺。恢复样稿 A 后可送审 |
| 运营提交，切换主管逐项审核 | 支持指定位置退回、版本差异和历史稿复用。核准后可导出含四份素材及 SHA-256 清单的演练 ZIP |
| 主管暂停包装依据 | 旧核准包失效，保留历史，重新确认依据后仍要送审 |
| 完成一组文案盲评 | 随机顺序比较固定示例的可用性与阅读时间，保留人工判断理由 |

公开演示可使用预置稿或粘贴获准的 AI 输出。本机服务可选配 Ollama。规则只做初筛，需要人工核对。当前没有卖家后台、实拍商品或真实投放结果。

## 再看一条花了 $210.28 却没有带来订单的查询

[**打开市场洞察**](https://rubishma.github.io/packbrief-ai-ops/#research)　·　[按案例实际操作](case-study/market-review.md)　·　[对比 2.0 与 2.1](https://github.com/rubishma/packbrief-ai-ops/compare/v2.0.0...v2.1.0)

美国站演练样本里，整体广告销售成本比（ACOS）为 **29.4%**。打开“查看证据”，可以看到买家搜索的是 `laptop sleeve`，触发它的是广泛匹配的 `electronics organizer`。运营需要先复核产品适配、归因窗口和其他查询的表现，再提出处理建议。

![搜索词查询、广告费分布与复核依据](case-study/market-v21.png)

| 可以实际操作的环节 | 能看到的依据 |
| --- | --- |
| 在“活动对账”核对三个广告活动，点开差额，再从搜索词建任务 | 13 组查询，5 组达到排查门槛。可追到原始行、投放目标、匹配方式及送审版本 |
| 在“店铺核对”点开 KIT-M | 成本在报告期中途变化，保留销售额，暂不计算扣成本后的金额 |
| 查看竞品价格变化与低星评论 | 保留日期、商品编号、来源和评论原文。主题由关键词规则初筛，需人工复读 |
| 切换主管，在“报表与模板”选择样例 | 六类 CSV、TSV、XLSX 文件预览、校验、整表替换与一次回退。可导出筛选 CSV 和全量简报 |

所有内置广告、库存及评论数据均为模拟，公开页面仅允许导入合成样本。独立报表不写入原有经营日报，不会修改真实广告或商品页面。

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
- [短片源码](tools/film.cjs)使用 Node.js、`@napi-rs/canvas`、`sharp`、Windows 字体与支持 libx264 的 FFmpeg。网页附带成片，运行网页无需这些制作工具。

## 技术验证

[![运行测试](https://github.com/rubishma/packbrief-ai-ops/actions/workflows/test.yml/badge.svg)](https://github.com/rubishma/packbrief-ai-ops/actions/workflows/test.yml)

```sh
node --test tests/core.test.js tests/operations.test.js tests/api.test.js tests/research.test.js tests/studio.test.js tests/impact.test.js
```

另有可选的浏览器验收脚本，需要本地已有 Playwright 与 Edge，运行 `npm run test:browser`。

测试覆盖复盘时窗、实验分流、售后去重、周报约束、公开交易汇总、上架快照、跨款错误、证据失效、审批权限、素材指纹、模型输出、跨活动与跨日抵消、回填窗口、时区、SKU 映射、成本有效期、金额和转化口径、零分母、导入约束、库存更新、审核退回、身份验证、并发写入、重启恢复和可选模型的接口替身。运行环境推荐 Node.js 24。较早版本可能打印 SQLite 实验性提示。

GitHub Pages 可从主分支 `/docs` 部署。GitHub Pages 仅运行浏览器版，不能运行 Node.js 或 SQLite。服务端代码、测试、制作工具与案例文档均在静态站点根目录之外。发布前请确认 `runtime/` 和账户信息未被打包。

## 项目边界

用于演示跨境电商运营的本机原型。商品、价格、广告、库存及成本均为模拟设定，未使用真实店铺凭证，不执行线上改价、采购、投放或上架。默认提供 AI 辅助制作的样例和可复核的规则检查。可选本地模型适配器需另行配置，不能用接口替身测试代替真实生成质量评估。详见[服务运行与正式接入条件](RUNBOOK.md)。
