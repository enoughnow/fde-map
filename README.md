# FDE 学习地图

**[打开学习地图](https://enoughnow.github.io/fde-map/)**　·　[按任务选起点](https://enoughnow.github.io/fde-map/start.html)　·　[双语文献](https://enoughnow.github.io/fde-map/#docs)　·　[English](README.en.md)

同一张订单有两次出库、三次收款，为什么报表里会出现六行？从这个[现场问题](https://enoughnow.github.io/fde-map/#learn/a1164052dc0a)出发，先看数据怎样被连接，再进入 SQL 专题补课，最后回到原来的交付任务。

FDE 学习地图面向想做前沿部署工程师（Forward Deployed Engineer）的开发者和实施顾问。从理解客户业务开始，学到系统集成、AI 应用、部署、验收和移交。手机和电脑共用同一个网址，无需登录。

[![FDE 学习地图 7.1 的主线地图与课程阅读](media/cover.png)](https://enoughnow.github.io/fde-map/)

## 从哪里开始

| 想做的事 | 入口 |
| --- | --- |
| 从头学习 | [第一课](https://enoughnow.github.io/fde-map/#learn/ad9bcd4311d6) · 沿 5 个阶段、12 个单元、118 节主课往下学 |
| 看全貌、跳过熟悉的内容 | [按分类查](https://enoughnow.github.io/fde-map/#browse) · 展开方向、路线和单元，直接点知识点 |
| 用数据核对业务 | [SQL 连接与聚合](https://enoughnow.github.io/fde-map/#learn/a1164052dc0a) · [用 Python 核对明细](https://enoughnow.github.io/fde-map/#path/frames) |
| 学会管理变更 | [Git 版本与 GitHub 协作](https://enoughnow.github.io/fde-map/#path/revision) |
| 做一次交付判断 | [出库案例](https://enoughnow.github.io/fde-map/#learn/scene.stock) · [收货地址变更后，原来的授权还有效吗？](https://enoughnow.github.io/fde-map/#learn/scene.permit) |
| 查术语和资料 | [全局搜索](https://enoughnow.github.io/fde-map/#search) · 电脑可用 `Ctrl K` 或 `⌘ K` |

点阶段可以在原处展开单元，再点课名开始阅读。右侧的浅色标签连接到选学专题。电脑上目录和正文并排显示，手机上点左上角「目录」即可回到当前课。点标题前的圆圈能标记已掌握。中文、English 和中英对照可在顶部切换，分享链接只包含学习位置。

| 看主线如何分支 | 对照原文读一课 |
| --- | --- |
| [展开数据方案阶段](https://enoughnow.github.io/fde-map/#stage/2) | [核对连接前后的行数](https://enoughnow.github.io/fde-map/#learn/a1164052dc0a) |
| [在主线中展开 SQL](https://enoughnow.github.io/fde-map/#branch/2-sqlops) | [查看 PostgreSQL 手册中的对应段落](https://enoughnow.github.io/fde-map/#read/03607eec7dc9cb75/15) |

![电脑端阅读课文，左侧保留展开的学习路线，右侧显示课程和可溯源的原文](media/desktop.png)

## 怎样使用精读和讲义

- **核心概念**给出知识点在工作中的用法。主线 118 节另有现场例子和自检题，目录中同名的学习项附有区分提示。
- **精读**按课选出两段可核对的文字。外部摘引注明作者、原文和许可，点击站内文献可以定位原段。「单元共读」是同一个单元各课共用的参考，附[395 个共读问题](专题单元共读.csv)。标为「本站课程」或「FDE Atlas 实训」的文字来自关联课程或练习。专题的关联由已有内容关系和关键词辅助选择，欢迎指出不合适的引用。
- **阅读指引**说明读什么、核对什么。站内阅读时长按中文每分钟约 360 字、英文每分钟约 200 词估算，练习和代码耗时另计。参阅[逐篇阅读指引](阅读指引.csv)、[服务设计短引](服务设计短引与出处.csv)和[技术文献短引](技术文献短引与出处.csv)。
- **自带讲义**。课程注明[95 个主题对应的章节页码](课程页码索引.csv)。持有对应版本的读者可选择自己的腾讯云人工智能 FDE 讲义（158 页）或 ADP FDE 讲义（276 页），在本机查看 104 段对应原文。须与指定文件完全一致。讲义未随网站分发，未选择文件也可以阅读课程和导读。若浏览器无法自动定位整页，请在 PDF 阅读器中输入标注页码。
- **动手自检**保留课程任务、随堂练习、个人标记和笔记。学完可直接前进到下一节。

## 7.1 收录范围

本版保留之前的全部课程、标识和顺序。地图把主线 12 个单元分为 5 个阶段，专题保留各自的顺序、前置知识和分支。课程内容版本为 `ef3747926cb904d1`。

| 内容 | 数量 | 可核对的清单 |
| --- | ---: | --- |
| 交付主线及专题 | 1 + 73 条 | [起点与分支](learning-order/01-路线起点与分支.csv) · [主线如何接入专题](learning-order/04-主线与专题衔接.csv) |
| 学习单元 | 407 个 | [顺序与前置知识](learning-order/02-单元顺序与前置.csv) |
| 知识点及检查项 | 11,195 + 363 项 | [逐项学习顺序](learning-order/03-全部学习项顺序.csv) |
| AI 与 ADP 嵌入主题 | 95 个 | [所在主课](learning-order/05-嵌入主题.csv) |
| FDE Atlas 实训 | 473 项 | [逐项来源](Atlas逐项来源.csv) |
| 交付案例及情境任务 | 48 + 8 项 | [案例](交付案例.csv) · [任务](情境任务.csv) |
| 随附双语文献 | 180 篇，含 52 篇节选 | [阅读与逐篇署名](https://enoughnow.github.io/fde-map/文献与逐篇署名.html) |
| 补充短引来源 | 40 篇服务设计资料和 114 篇技术文献 | [许可分区](许可分区.json) |
| 原站文献及视频 | 154 + 22 个入口 | [文献](文献收录与许可.csv) · [视频](视频入口.csv) |

## 离线学习

首次打开请保持联网，点击顶部云朵图标。显示“可离线阅读”后，课程、实训与随附双语文献就可以在当前浏览器离线打开。原站链接和外部视频需要联网。

- **iPhone / iPad**　在 Safari 中打开网址，点分享，选择“添加到主屏幕”。
- **Android**　在 Chrome 浏览器菜单中选“安装应用”或“添加到主屏幕”。
- **电脑**　可直接收藏网址，或用 Chrome、Edge 的安装入口。
- **微信内打开**　需要安装时，用右上角的菜单改在系统浏览器打开。

首次从主屏幕图标启动时也请联网检查缓存。设备空间不足时，系统可能回收网站数据。个人笔记和记录保存在当前浏览器，不会自动跨设备同步。需要迁移时，在[备份与设置](https://enoughnow.github.io/fde-map/#settings)导出和导入 JSON。详见[隐私说明](PRIVACY.md)。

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
