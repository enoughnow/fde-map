[返回《原理篇》](README.md)

以下说明对应保留的 9.0 课程和资料。通过[资料库](https://enoughnow.github.io/fde-map/materials.html)使用原来的界面。

# FDE 学习地图

**[打开学习地图](https://enoughnow.github.io/fde-map/materials.html)**　·　[按任务选起点](https://enoughnow.github.io/fde-map/start.html)　·　[文献中心](https://enoughnow.github.io/fde-map/materials.html#docs)　·　[English](COMPANION.en.md)

货车 20:00 发车，应装 12 箱，19:40 只有 8 箱扫码。复核员问“大模型能告诉我这单今天能走吗？” 先[定义现场需要的判断](https://enoughnow.github.io/fde-map/materials.html#learn/n.llm-assistant)，再[逐项加入规则、订单和扫码记录](https://enoughnow.github.io/fde-map/materials.html#learn/n.rag-pack)，看哪条证据能改变结论。

FDE 学习地图面向想做前沿部署工程师（Forward Deployed Engineer）的开发者和实施顾问。从理解客户业务开始，学到系统集成、AI 应用、部署、验收和移交。手机和电脑共用同一个网址，无需登录。

[![FDE 学习地图 8.0 的主线地图与课程阅读](media/cover.png)](https://enoughnow.github.io/fde-map/materials.html)

## 9.0　跟着一个具体问题学会判断

[从第一课开始](https://enoughnow.github.io/fde-map/materials.html#learn/ad9bcd4311d6) · [大模型怎样读留言](https://enoughnow.github.io/fde-map/materials.html#learn/n.llm-basics) · [计算机怎样执行指令](https://enoughnow.github.io/fde-map/materials.html#learn/adc1c1095b2b) · [全局搜索](https://enoughnow.github.io/fde-map/materials.html#search) · [逐课出处](逐课详解与出处.csv)

怎样判断一次重复上报有没有造成重复出库？一张写着“已完成”的单子，到底完成了哪一步？沿着课程里的数据和时间线，看看证据怎样改变结论，再决定要做哪一项练习。

每节课都从本节的概念、原理和例子开始。全站为 11,440 个专题知识点、190 节主线课和 95 个嵌入主题各写了一篇中英文详解，共 11,725 篇。每篇都能单独阅读，配有一道自测题和解答。8.1 的 680 篇图解讲义、术语例解、精读、案例、原站出处和 P7 交付实战都保留。

| 从哪里读 | 带着什么问题读 |
| --- | --- |
| [主线 · 检索增强生成](https://enoughnow.github.io/fde-map/materials.html#learn/a8b02681fe1a) | 退货条款已经找全，回答为什么还漏了拆封限制？跟着第 5 条从检索走到回答。 |
| [专题 · SQL 窗口函数](https://enoughnow.github.io/fde-map/materials.html#learn/a53f69dd6f00) | 同一批库存，为什么能算出 68 和 188 两种总数？查看每一行旁边的仓库合计。 |
| [嵌入主题 · 对账技能](https://enoughnow.github.io/fde-map/materials.html#learn/p4865f45c638) | 一条发货记录上报两次，要扣掉一次还是暂停对账？试着更改第二条记录的数量，核对 Python 输出。 |

133 个新增案例可调整条件并追踪中间结果。读到「想一想」，先试着给出判断，再展开答案对照理由。可以在同一题切换中英文，阅读其他课后返回，本次打开的答案仍然保留。专题里的单元原理可以按需展开。点击「本节参考」可查看文献详情和关联课程。文献中心共收录 11,771 个文献网址和 242 个视频入口。数字和人物用于教学演示。案例中的结论不代表真实客户的实测效果。

切换中文、英文或中英对照，仍在同一个知识点。全局搜索同时检索新增讲解。离线阅读须先在线完成整包缓存，站外文献和视频需要访问原站。旧章节链接和学习记录沿用原有标识。

## 8.1　先读懂概念，再看它怎样改变一次判断

[讲义目录](https://enoughnow.github.io/fde-map/materials.html#concepts)　·　[术语与例解](https://enoughnow.github.io/fde-map/materials.html#terms)　·　[第一课](https://enoughnow.github.io/fde-map/materials.html#learn/ad9bcd4311d6)　·　[大语言模型](https://enoughnow.github.io/fde-map/materials.html#learn/a2cacc8fac81)　·　[检索增强生成](https://enoughnow.github.io/fde-map/materials.html#learn/a8b02681fe1a)　·　[智能体](https://enoughnow.github.io/fde-map/materials.html#learn/a2f069fd49a6)　·　[MCP](https://enoughnow.github.io/fde-map/materials.html#learn/af9ec49d7bca)　·　[技能](https://enoughnow.github.io/fde-map/materials.html#learn/n.agent-skills)

11,725 个学习项都可以从概念开始。190 节主线课和 95 个嵌入主题各有自己的讲解。73 条子路线按 395 个单元讲原理，每个知识点还配有针对这一项的解释。在 8.1 中，首次读到单元时会随课展开原理。接着看具体例子和相关资料，再决定是否做自检和 P7 实训。

正文中带点状下划线的词可以原地展开。术语表按 11 个方向整理了 200 个中英文概念，每个都有例子和关联课程。

共有 680 篇双语讲义，配 680 幅图解和 1430 个视图。8,823 处既有精读前增加了概念导读，另 2,617 处补充了解释与示例。原来只与整章或延伸阅读关联的 2,102 个学习项，现可直接打开各自的双语阅读问题与原站出处。

## 资料从哪里来


[打开文献中心](https://enoughnow.github.io/fde-map/materials.html#docs)　·　[历史补录](https://enoughnow.github.io/fde-map/materials.html#library/old)　·　[新增原站](https://enoughnow.github.io/fde-map/materials.html#library/newdocs)　·　[站内双语](https://enoughnow.github.io/fde-map/materials.html#library/both)　·　[视频](https://enoughnow.github.io/fde-map/materials.html#library/video)　·　[原版书架](https://enoughnow.github.io/fde-map/materials.html#books)

文献中心有 10,595 个不同的文献网址与 242 个视频入口。8.0 的 9,445 个网址和补录的 878 条历史记录中，有 1 条去除追踪参数后同址。本版另为概念讲解选入 273 个原站页面。原文中的章节锚点仍可从引用处直达。原版书架有 334 条记录，其中 180 份在站内提供双语正文或节选。仅提供外链的资料须去原站阅读。版权与使用条件以相应发布者的说明为准。链接核查记录反映检查时的响应，不保证后续可访问，也不等同于阅读全文或观看了视频。

从[全局搜索](https://enoughnow.github.io/fde-map/materials.html#search)输入 RAG、MCP、Python 或发布机构。打开资料标题查看关联学习项，从课程里的「本课文献」返回资料集合。支持按来源、类型、路线、领域和阅读方式筛选。外部链接与站内内容分开标记。[下载来源清单](文献中心与原站.csv)。8.0 所有课程、练习及 P7 可运行项目保留原标识和内容。

## 8.0　把一笔采购差异做成可运行的交付项目

[从第 1 站开始](https://enoughnow.github.io/fde-map/materials.html#learn/n.mandate.a/p7-01)　·　[下载电脑实训包](practice/P7.zip)　·　[实验和课程对照](交付实验与课程.csv)　·　[113 道岗位变题](岗位变题与复核.csv)　·　[有出处的资料导读](交付实验资料与视频.csv)

**开票 95 件，净收 90 件。财务问能否直接冲掉多出的 5 件。** 第 1 站先谈授权，第 4 站按历史箱规重算，第 8 站查有效条款，第 9 站在模拟账中故意丢失回执。最后一站检查还有哪些不具备推广条件。12 个阶段接在已有 12 个主线单元。原有十步案例、题目和读物仍可按原路径学习。

| 在哪里练 | 可以做什么 |
| --- | --- |
| 手机或电脑浏览器 | 在原课点“交付实战”。切换 [G14 历史箱规](https://enoughnow.github.io/fde-map/materials.html#learn/a1d7d1de01ed/g14)，比较 [G04 检索评测](https://enoughnow.github.io/fde-map/materials.html#learn/n.rag-hybrid/g04)，再试 [G08 跨岗工时](https://enoughnow.github.io/fde-map/materials.html#learn/n.outcomes.b/g08)。12 道决策题可以导出记录。 |
| 本机 Python 3.10+ 与 SQLite | 完整解压，在 Windows 双击 `START-P7.cmd`，或在解压目录执行 `python run.py serve --open`。按收货、复核、财务三个角色走一遍。详细说明在 `START-HERE.md`。 |
| 验证与交接 | 先执行 `python run.py demo`，再执行 `python run.py check`。从 `local-data/reference/evidence/` 复核 12 份记录。用 `python run.py test` 运行测试。默认功能不需要账号或外部服务。 |

30 个方向覆盖 190 节主课与 76 个相关子知识点，另有 113 道基于岗位能力设计的虚构变题。每个方向都可以试算、看操作与预期、练习反例、查原站。展开“核对实训包的输出”，能在手机上对照本版合成样本实跑的原始字段。资料表里有 51 份官方文档或标准、1 份厂商社区资料、8 篇 CSDN、6 篇稀土掘金和 30 条 B 站视频导读。视频依据公开目录信息筛选。

用 `python run.py compare --details` 对照检索基线和候选规则。已用来诊断的 12 题从 8 题答对升到 12 题。再用 24 道合成题同时核对引用和动作，答对数从 14 升到 21。工作台可逐题重现剩下的三次失败，检查候选遗漏、错误澄清和跨领域误答。

本机练习实际执行 HTTP 请求、数据库事务、重启恢复和检索。ERP 对端、账号、样本、设备和审批均为模拟。参考项目最终保留 **HOLD**，请用最后一站列出的未验证项决定还要补哪些证据。网页试算没有连接你的本机服务。命令行另有可选的托管模型接口，须明确启用，可能产生 API 费用。

[![P7 采购复核工作台。左侧 12 个阶段，右侧切换任务与运行实验](media/workshop.png)](https://enoughnow.github.io/fde-map/materials.html#learn/n.mandate.a/p7-01)

## 7.4　原课内的岗位练习

首页的“练习与资料”可按阶段、机构或关键词查找。点结果会在原课展开对应位置。资料导读与作答页都可离线使用，播放和原文由原站提供。

- [第 33 课 · 工单超耗和库存短少](https://enoughnow.github.io/fde-map/materials.html#learn/a0ad840e9401/practice) 先算两种差异，再写给生产和仓库各一条确认请求。
- [第 115 课 · 检索和回答分开验收](https://enoughnow.github.io/fde-map/materials.html#learn/n.intelligence.b/practice) 找出检索已命中但生成仍答错的样本。检查系统报告是否用了正确分母。
- [第 117 课 · 总体赢了，分组却都输了](https://enoughnow.github.io/fde-map/materials.html#learn/a74df0490d51/practice) 用同一权重重新比较两版，写出是否继续放量的结论，再看[辛普森悖论的视频导读](https://enoughnow.github.io/fde-map/materials.html#learn/a74df0490d51/watch)。

[60 道岗位练习](岗位练习与交付.csv)各有独立情境、数值核对、交付要求、推导和两节相关课。题目为原创教学模拟，系统仅核对数值。文字方案请根据参考作答复核，刷新前可导出。

[252 份原站资料和 190 条 B 站视频导读](主线原站资料与视频.csv)分布在 190 节主课。可单独筛选 OpenAI（55）、Google（63）、工信部网站（24，含联合发布和行业组织解读）、Microsoft（28）或 PDF（10，按文件类型交叉统计）。视频依据公开目录、发布者、分集或简介选取，未逐部观看。外部链接可能失效、需要登录或受地区限制。读者应以原文与实际版本核对适用范围。

## 跟一张采购单到验收

仓库收到 90 件，发票开了 95 件。财务希望助手自动冲销。先查有没有漏记收货，再向采购确认价格。打开[第 2 课的 P7 贯穿案例](https://enoughnow.github.io/fde-map/materials.html#learn/n.mandate.a/pilot)，沿 10 步演练给出自己的处理判断、复核证据和回退时刻。

- **先练一件具体的事。** 在首页点“现场任务”，按交付阶段或关键词筛选。90 个中英双语任务分布在原有 12 个单元内，每个都有现场条件、三个处理选择、对应反馈和交付件示例。14 个任务可以改变数值试算。[任务与原站参考](现场任务与参考.csv)列出课号、交付件和 96 份原站参考资料。123 条中英文导读分别指向各任务要核查的内容。
- **打开可运行实训。** 在[第 55 课](https://enoughnow.github.io/fde-map/materials.html#learn/a3b2d6b77a3a/task)对 16 条事件做三单核对，在[第 117 课](https://enoughnow.github.io/fde-map/materials.html#learn/a74df0490d51/task)重放 10 条检索及工具执行记录，或在[第 175 课](https://enoughnow.github.io/fde-map/materials.html#learn/a2e2422be3f9/task)检查四组传感器时序。所有示例都使用模拟数据，在浏览器内运行。
- **保留自己的交付记录。** 选择“P7 贯穿案例”后，用“下一步”在同一标签页继续。十步共 20 个数字或时刻可核对。文字判断需要人来评审。草稿只在当前页面内存中暂存，离开或刷新前请先导出。只填写虚构信息。

- **在电脑上复核。** [下载 P7 实训包](practice/P7.zip)，在第 106 课辨认召回错误，第 128 课用 `python p7_client.py --trace` 运行 MCP 客户端，追踪一次从查单到引用的过程。在本机用 Python 3.9+ 和 SQLite 运行。全部使用教学数据，未调用语言模型。原代码与作答文件见包内 README.md。

## 从哪里开始

| 想做的事 | 入口 |
| --- | --- |
| 从头学习 | [第一课](https://enoughnow.github.io/fde-map/materials.html#learn/ad9bcd4311d6) · 沿 5 个阶段、12 个单元、190 节主课往下学 |
| 看全貌、跳过熟悉的内容 | [按分类查](https://enoughnow.github.io/fde-map/materials.html#browse) · 展开方向、路线和单元，直接点知识点 |
| 用数据核对业务 | [SQL 连接与聚合](https://enoughnow.github.io/fde-map/materials.html#learn/a1164052dc0a) · [用 Python 核对明细](https://enoughnow.github.io/fde-map/materials.html#path/frames) |
| 用 AI 交付原型 | [LLM 入门](https://enoughnow.github.io/fde-map/materials.html#learn/n.llm-basics) · [Vibe Coding](https://enoughnow.github.io/fde-map/materials.html#learn/n.vibe-coding) · [约定结构化输出](https://enoughnow.github.io/fde-map/materials.html#learn/n.structured-outputs) |
| 验证 AI 应用 | [RAG 召回率](https://enoughnow.github.io/fde-map/materials.html#learn/n.rag-score) · [Agent 的下一步](https://enoughnow.github.io/fde-map/materials.html#learn/n.agent-loop) · [MCP 工具调用](https://enoughnow.github.io/fde-map/materials.html#learn/n.mcp-tools) · [编写 SKILL.md](https://enoughnow.github.io/fde-map/materials.html#learn/n.skill-md) |
| 学会管理变更 | [Git 版本与 GitHub 协作](https://enoughnow.github.io/fde-map/materials.html#path/revision) |
| 做一次交付判断 | [出库案例](https://enoughnow.github.io/fde-map/materials.html#learn/scene.stock) · [收货地址变更后，原来的授权还有效吗？](https://enoughnow.github.io/fde-map/materials.html#learn/scene.permit) |
| 查术语和资料 | [全局搜索](https://enoughnow.github.io/fde-map/materials.html#search) · 电脑可用 `Ctrl K` 或 `⌘ K` |

点阶段可以在原处展开单元，再点课名开始阅读。右侧的浅色标签连接到选学专题。电脑上目录和正文并排显示，手机上点左上角「目录」即可回到当前课。点标题前的圆圈能标记已掌握。中文、English 和中英对照可在顶部切换，分享链接只包含学习位置。

| 看主线如何分支 | 对照原文读一课 |
| --- | --- |
| [展开数据方案阶段](https://enoughnow.github.io/fde-map/materials.html#stage/2) | [核对连接前后的行数](https://enoughnow.github.io/fde-map/materials.html#learn/a1164052dc0a) |
| [在主线中展开 SQL](https://enoughnow.github.io/fde-map/materials.html#branch/2-sqlops) | [查看 PostgreSQL 手册中的对应段落](https://enoughnow.github.io/fde-map/materials.html#read/03607eec7dc9cb75/15) |

[![第 108 课的交互练习。左侧保留主线位置，右侧勾选制度、订单与扫码记录，核实发运承诺](media/desktop.png)](https://enoughnow.github.io/fde-map/materials.html#learn/n.rag-pack)

## 怎样使用精读和讲义

- **主线中的大模型应用**。72 节大模型应用课从第 3 课开始，穿插在原有的需求、数据、原型、集成、智能化、验收和交接各环节。72 节大模型应用课和原有的 5 个关键概念都有“试一试”。调节参数或切换输入，观察同一业务场景的判断怎样变化。示例在浏览器中计算，不需要模型账号或密钥。展开练习下面的“样例”就能查看和保存固定输入、验收表或交付文件，例如[检索评测标注](https://enoughnow.github.io/fde-map/materials.html#learn/n.rag-score)、[两组 MCP 请求与响应](https://enoughnow.github.io/fde-map/materials.html#learn/n.mcp-tools)和 [SKILL.md](https://enoughnow.github.io/fde-map/materials.html#learn/n.skill-md)。
- **逐课精读**。原来依赖同一份单元材料的 8,823 张卡片，现在各有独立的中英讲解、案例和原文定位。有合适的第二出处时，“对照阅读”会给出针对本题的阅读提示。展开“延伸阅读与原文摘录”还能看到旧版的引文和[395 个单元问题](单元延伸问题.csv)。原有选文部分由课程关系和关键词辅助匹配，具体来源与许可随文标注。
- **对照中英文原段**。每节新课在「技术参考附录」里都配了一段单独选取的授权材料和一道对读问题。以[MCP 的角色分工](https://enoughnow.github.io/fde-map/materials.html#learn/n.mcp-architecture)为例，展开「原文对读」，先数一数复核台用了几个客户端，再点文献标题查看上下文。
- **核对出处**。从[技术参考附录](https://enoughnow.github.io/fde-map/materials.html#credits)按单元查阅 OpenAI、Google、MCP 和 Agent Skills 等文档，或下载[主线附录](主线技术参考附录.csv)和[8,895 张卡片的精读出处](知识点精读与出处.csv)。案例中的订单、规则和数字用于教学。站内文献可以[定位到原段](https://enoughnow.github.io/fde-map/materials.html#read/03607eec7dc9cb75/15)。[阅读时间](阅读指引.csv)按每分钟约 360 字中文或 200 词英文估算，不含练习时间。
- **对照讲义**。网站提供[95 个嵌入主题的章节页码](课程页码索引.csv)和[923 条补充对照](知识点讲义对照.csv)。读者可自行选择同版腾讯云 AI FDE 讲义（158 页）和 ADP FDE 讲义（276 页），在当前标签页中核对 292 段原文。讲义及原文未随网站分发。无文件也能阅读课程、案例和导读。
- **动手自检**。190 节主课都有独立的判断题或思考题。先写下自己的判断，再点“看判断依据”对照解法。你可以直接标记已掌握，继续下一节。

## 8.0 收录范围

全站共 11,725 张学习卡。7.4 的卡片、学习顺序、90 个现场任务、10 步贯穿案例和 60 道岗位练习原样保留。专题保留各自的顺序、前置知识和分支。[版本信息](version.json)记录当前构建和离线文件校验值。

| 内容 | 数量 | 可核对的清单 |
| --- | ---: | --- |
| 交付主线及专题 | 1 + 73 条 | [起点与分支](learning-order/01-路线起点与分支.csv) · [主线如何接入专题](learning-order/04-主线与专题衔接.csv) |
| 学习单元 | 407 个 | [顺序与前置知识](learning-order/02-单元顺序与前置.csv) |
| 知识点及检查项 | 11,267 + 363 项 | [逐项学习顺序](learning-order/03-全部学习项顺序.csv) |
| AI 与 ADP 嵌入主题 | 95 个 | [所在主课](learning-order/05-嵌入主题.csv) |
| FDE Atlas 实训 | 473 项 | [逐项来源](Atlas逐项来源.csv) |
| 交付案例及情境任务 | 48 + 8 项 | [案例](交付案例.csv) · [任务](情境任务.csv) |
| 随附双语文献 | 180 篇，含 52 篇节选 | [阅读与逐篇署名](https://enoughnow.github.io/fde-map/文献与逐篇署名.html) |
| 补充短引来源 | 40 篇服务设计资料和 114 篇技术文献 | [许可分区](许可分区.json) |
| 原课程外链文献及视频 | 154 + 22 个入口 | [文献](文献出处与许可.csv) · [视频](视频入口.csv) |

## 离线学习

从旧版升级时，请点顶部云朵图标检查更新，按提示应用新版，无需清空学习记录。首次打开请保持联网，点击顶部云朵图标。显示“可离线阅读”后，课程、实训与随附双语文献就可以在当前浏览器离线打开。原站链接和外部视频需要联网。

- **iPhone / iPad**　在 Safari 中打开网址，点分享，选择“添加到主屏幕”。
- **Android**　在 Chrome 浏览器菜单中选“安装应用”或“添加到主屏幕”。
- **电脑**　可直接收藏网址，或用 Chrome、Edge 的安装入口。
- **微信内打开**　需要安装时，用右上角的菜单改在系统浏览器打开。

首次从主屏幕图标启动时也请联网检查缓存。设备空间不足时，系统可能回收网站数据。个人笔记和记录保存在当前浏览器，不会自动跨设备同步。需要迁移时，在[备份与设置](https://enoughnow.github.io/fde-map/materials.html#settings)导出和导入 JSON。详见[隐私说明](PRIVACY.md)。

## 本地运行与检查

下载或克隆整个仓库，在仓库根目录运行下列命令，再用浏览器打开 [localhost:8000](http://localhost:8000/)。网页通过 HTTP 加载各卷文件，直接双击 `index.html` 无法完整运行。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

可用 Node.js 22 直接检查文件完整性，或把指定文献连同署名和适用许可导出到新目录。无需安装 npm 依赖。

```sh
node tools/verify.cjs
node tools/export-reading.cjs --list
node tools/export-reading.cjs afdfedb702569cd6 reading-export
```

网页为静态发行版，包含站点入口、分卷课程、浏览器阅读器和离线缓存脚本。`version.json` 列出内容数量、离线文件与 SHA-256 摘要。在 HTTPS 静态服务器上原样托管时，请保留根目录结构和 `.nojekyll` 文件。

## 来源和许可

- 原创部分允许依照[随附许可](LICENSE.txt)原样使用和再分发。修改、改编及发布修改版的权利保留。另有许可的材料分别按其条款使用。
- 文献、译文、代码示例与第三方依赖具有各自的许可与署名要求。参阅[来源说明](来源说明.md)、[逐篇记录](文献出处与许可.csv)、[第三方通知](THIRD_PARTY_NOTICES.txt)和 [FDE Atlas 专项说明](Atlas专项说明.txt)。
- 课程、案例和译文含 AI 生成或辅助整理内容。重要决策请对照产品版本、官方资料与实际运行条件核实。

发现错误时，可以[提交问题](https://github.com/enoughnow/fde-map/issues)，附上当前页面链接、语言和复现步骤。请勿附带个人备份、客户资料或真实业务数据。
