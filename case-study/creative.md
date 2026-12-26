# PackBrief PB-01 美国站广告交付单

买家看到配件时就应知道包装里有什么。两支广告都用空包交代售卖范围，线材与充电器出现时同步标明 **Pouch only. Accessories not included.** 全片无人物、无对白，静音可读。

| 渠道 | 素材 | 信息 |
| --- | --- | --- |
| 竖屏社交广告 | [登机篇](../docs/showcase/boarding.mp4) · 16 秒，1080 × 1920 | 从机场到收纳细节，片尾补充闭合外尺寸 |
| 商品页视频 | [横屏篇](../docs/assets/packbrief.mp4) · 15 秒，1920 × 1080 | 四个独立环与拉链网袋，片尾重申只售空包 |
| 社交海报 | [机场篇](../docs/showcase/gate.png) · [桌面篇](../docs/showcase/loops.png) · 1080 × 1920 | 前者展示所售商品，后者说明使用方式 |
| 商品副图 | [尺寸](../docs/assets/size.png) · [场景 A](../docs/assets/use.png) · [场景 B](../docs/assets/variant.png) · 1600 × 1600 | 场景 B 只比 A 多一行闭合外尺寸，保留单变量对照 |

## 分镜

| 时间 | 镜头 | 买家看到的内容 |
| --- | --- | --- |
| 0–1.5 秒 | 橙色拉绳与拉链微距 | 品牌、型号和品类 |
| 1.5–4 秒 | 机场空包 | 展开的收纳结构 |
| 4–8.5 秒 | 四格依次点亮，再看上盖 | 四个弹力环分别固定卷好的线 |
| 8.5–10.5 秒 | 装入道具的网袋 | 小件收纳示意，配件不附送 |
| 10.5–12.5 秒 | 拉链与细网特写 | 下层是一个拉链网袋 |
| 12.5 秒至结束 | 空包与包装声明 | PB-01 橄榄绿，仅含空包 |

**英文帖文**

> Ready for boarding? Keep your cords in four separate elastic loops and tuck small items into the zippered mesh pocket. PackBrief PB-01 in olive. Pouch only. Accessories not included.

## 制作与使用限制

[制作脚本](../tools/film.cjs) 从 [六张无人物概念图和项目原配乐](../tools/media/) 排版并剪辑。使用 Windows 上的 Arial 和 Georgia，安装 Node.js、@napi-rs/canvas、sharp 并配置支持 libx264 的 FFmpeg 后，在仓库根目录执行 `node tools/film.cjs`。可用 `--stills` 或 `--video` 单独生成。编码为 30 fps、H.264、AAC。重新制作后须核对上架工作台的素材指纹。

原图由 AI 辅助生成，镜头间线头款式、光线和缝线细节有差异。道具只演示用法，不能推断兼容性。上线前需核实实物材质、尺寸、实际包装、素材授权与渠道安全区。商品与投放为演练，没有真实点击或转化结果。

如后续测试场景 A、B，保持受众、价格、出价和商品页其他内容一致，按随机分流比较每组配件咨询订单占有效订单的比例。两张社交海报的文案和构图均不同，不能单独归因于背景。
