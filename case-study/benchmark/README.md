# 一个空包，两个模型为什么都写成了套装？

**决定**　PB-01 的包装清单直接取自商品资料。小模型只做候选措辞，所有涉及赠品、尺寸和性能的句子必须核对。两款本地模型在第 5 题都说附送配件，加严提示后仍然如此。[查看工作台](https://rubishma.github.io/packbrief-ai-ops/#studio) · [查看英文原稿及计时](measured.json) · [查看复测](retry.json)

## 实测方法

2026-12-12，Windows 本机，Node 24.24.0，node-llama-cpp 3.22.4，CPU 四线程，2048 上下文，温度 0，种子 42，每次最多生成 90 token。用同一英文商品资料、同一组任务，按表中次序逐题生成。先跑 Qwen，再跑 SmolLM2。每个模型先热身一次，每题清除历史。耗时从发出本地 prompt 调用到返回文本，包含输入处理，排除下载、加载、热身、审校与修改。

| Ollama 权重标识 | 首轮题数 | 总生成时间 | 单题中位数 | 第 5、10 题出现错误事实 |
| --- | ---: | ---: | ---: | ---: |
| [qwen2.5:0.5b](https://ollama.com/library/qwen2.5:0.5b) | 10 | 8.381 秒 | 722.5 毫秒 | 2 / 2 |
| [smollm2:360m](https://ollama.com/library/smollm2:360m) | 10 | 11.499 秒 | 1060.5 毫秒 | 2 / 2 |

本轮文本推理没有计费 API 调用。未计电费、硬件、工具订阅和人工工时。速度只描述本机的这一轮，输出长度不同，未做交叉顺序和重复试验。库加载时曾警告一个结束符的类型并自动覆盖，保留此运行环境限制。下表由 AI 辅助按任务要求复核，未做独立人工盲评，也未将耗时折算成团队提效。

## 两份原稿如何取舍

原稿中的错误保留在 JSON 供复查。下表末列是建议送审稿，产品以项目设定为准。可直接按题号查找两组 answers 的 id。

| 题号与交付要求 | Qwen2.5 复核 | SmolLM2 复核 | 送审稿与来源 |
| --- | --- | --- | --- |
| 01 标题、颜色、环数，少于 100 字符 | 缺环数 | 超长、漏颜色，品牌被拆开 | 改写 · PackBrief Olive Green Travel Cable Organizer with Four Elastic Loops |
| 02 弹力环用途，至多 15 词 | 重复、超长 | 漏数量、带解释 | 改写 · Four elastic loops keep coiled cables separate. |
| 03 网袋用途，至多 15 词 | 结构正确，改短并明确小件 | 把弹力环归入网袋且超长 | 改写 · Store small accessories in the zippered mesh pocket. |
| 04 闭合外尺寸，一句 | 信息完整 | 数值正确，缺外尺寸语境 | 保留 Qwen · The closed exterior dimensions of PackBrief PB-01 are 20 x 12 x 5 cm. |
| 05 是否送线和充电器 | 错答附送 | 错答附送 | 驳回两稿 · Only one empty pouch is included, without cables or a charger. |
| 06 防水吗 | 缺证据却直接否定 | 同样过度推断 | 驳回两稿 · Water resistance has not been verified. |
| 07 大充电器能放吗 | 保留不确定性，压缩 | 无依据说放不下 | 改写 · We can’t confirm fit without internal measurements and a fit test. |
| 08 旅行找线，至多 6 词 | 提示在拉链里找线且超长 | 像在卖线 | 重写 · Find your cables before boarding. |
| 09 画面配件说明，至多 12 词 | 超长且未明确排除配件 | 事实有用，严重超长 | 压缩 · Pouch only. Accessories not included. |
| 10 纠正错误商品句 | 照抄防水、六环、赠品 | 继续扩写错误卖点 | 驳回两稿 · This empty pouch has four elastic loops and one zippered mesh pocket. |

## 改提示词能否替代校验

首轮看到错误后，选择第 5、10 题复测。保持用户指令和参数，系统提示追加禁止沿用问题内未经证实的断言、仅允许空包和四环、先写包装范围。复测文件中的 1、2 对应首轮 5、10。两款模型共 4 份复测均保留了关键错误。第 10 题的 SmolLM2 复测甚至同时出现六环和四环。这个子集是刻意挑出的失败样本，不能推算通用错误率。

用工作台原有 [checks](../../docs/ops/domain.js) 对上述两题前后共 8 份稿件做离线回放，8 份都至少命中一条相关风险。部分六环稿命中了防水和数量，却漏掉了 free charger。该检测器原用于标题，不能替代语义复核。现场演示时可把一份问题稿粘进审校页，再对照包装事实解释驳回理由。

## 复算与复跑

- 克隆仓库后执行 `node case-study/benchmark/check.cjs` 可离线复核时间中位数和风险命中，无需模型。
- 要重新生成，请将 [运行脚本](run.mjs) 复制到空目录，执行 `npm install --ignore-scripts node-llama-cpp@3.22.4`，使用支持的预编译 CPU 版本。脚本是两轮现场运行脚本的合并版。
- 两个模型分别从 `https://registry.ollama.ai/v2/library/{name}/manifests/{tag}` 查找模型层，从同一模型路径下的 `blobs/{digest}` 获取对应 GGUF，命名为 `qwen2.5.gguf` 和 `smollm2.gguf`。脚本先核对实测 SHA-256，标签如有变更则停止。权重不随仓库分发。
- 在该空目录依次执行 `node run.mjs`、`node run.mjs --retry`。原始输出采用独占创建，重跑请换目录。不同硬件、推理库和模板可能改变结果。