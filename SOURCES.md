# 资料来源与使用说明

查阅日期为 2026-12-12。品牌页的定价、地区、库存及活动可能变化。以下为公开页面观察，未采集客户个人信息、平台销量、站内热搜或付费后台数据。

## 竞品样本

| 品牌与链接 | 页面可见信息 | 使用范围 |
| --- | --- | --- |
| [Thule Subterra 2 PowerShuttle](https://www.thule.com/en-us/organizers/electronic-organizers/thule-subterra-2-powershuttle-_-3205037) | Small，27.95 USD。尺寸、弹力环及口袋 | 信息层级、取物方式 |
| [Bellroy Tech Kit](https://bellroy.com/products/tech-kit) | 有平摊打开、弹力收线和网袋的描述，未确认具体售价 | 使用场景观察 |
| [Peak Design Tech Pouch](https://www.peakdesign.com/products/tech-pouch) | 页面呈现 Small、单包和电源套装选项。页面促销价 $44.96，常规价 $49.95。货币地区未独立核实 | 包装范围的说明方式 |

样本数量小，款式和地区口径不一致，因此不计算市场均价，不据此推断需求规模。三个品牌的页面只做文字概括和链接引用，项目中未复制其产品图片。

## 平台资料

- [Amazon 搜索优化指南](https://sell.amazon.com/blog/amazon-seo) 用于梳理关键词、标题、要点及照片。参考其白底和商品在画面中占比至少 85% 的拍摄建议。概念样稿没有通过类目上架校验。
- [Amazon 商品信息创建指南](https://sell.amazon.com/blog/amazon-product-listings) 用于理解商品属性、图片与文案的一致性，以及生成式 AI 的辅助范围。
- [Amazon Product Opportunity Explorer](https://sell.amazon.com/tools/product-opportunity-explorer) 用于规划后续真实调研所需的需求、搜索词、评论和退货数据。
- [Amazon Manage Your Experiments](https://sell.amazon.com/tools/manage-your-experiments) 用于理解随机分组、商品和品牌资格与内容实验。
- [Google Trends 数据说明](https://support.google.com/trends/answer/4365533?hl=en) 用于解释相对热度指数。访问[美国近 12 个月三个词的对比页](https://trends.google.com/trends/explore?date=today%2012-m&geo=US&q=travel%20cable%20organizer,tech%20pouch,cable%20organizer)时遇到 HTTP 429，未得到可用的热度序列或上升查询。网页中只有本地导入能力。
- [GitHub Pages 说明](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) 用于设计无后台、相对路径的静态站点。

## 数据和素材

1. PB-01 的颜色、尺寸、内部结构及包装为虚拟设计条件。[日数据](docs/data/traffic.csv)为构造的教学样本，采用假设的七天点击归因窗口，不代表 Amazon 统一口径。所有订单归到点击日期，模拟期末已等待归因结束。
2. [两版文案](prompts/listing.json)与关键词候选由 Codex 辅助起草。[商品图与提示词](prompts/images.md)说明制作步骤。图片为内置图像生成工具创作的概念样品，非品牌实拍，无供应商实物或检测报告。
3. 图标、页面、动效及配乐由项目代码制作，未使用外部字体下载、商业曲库或第三方视频素材。作品保留了生成素材的局限，正式商业使用需另行核对真实样品、权利和平台规定。
4. 新版加入的 PB-02 和 PB-03 同为虚拟样品。经营模块覆盖 28 天共 84 条模拟日报，日销售额、库存、成本、广告分组名称均为演练参数。[运营手册](RUNBOOK.md)列明数据口径、样本规则和使用边界。
5. 浏览器版可离线使用。经营日报、任务和库存变更在浏览器本地保存。服务版在本机保存工作区。启用可选的本机模型时，只有预置商品资料会交给该本机服务。PB-01 专题的趋势导入只在当前页面会话生效。

## V2.3 公开历史数据

Chen, D. (2015). [Online Retail](https://doi.org/10.24432/C5BW33). UCI Machine Learning Repository. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [原始数据页](https://archive.ics.uci.edu/dataset/352/online+retail)。

本项目按取消前缀和单价数量条件分类，按发票编号去重，并汇总国家和月份。未发布原始明细。详见[变换过程与复核](case-study/validation-v23.md)及[计算脚本](tools/retail_audit.py)。原始 ZIP 的 SHA-256 为 `f5385cbb54bbebf7196389109c6b0621faab0c304e3702548165e71c84aede8b`。
