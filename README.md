# 前沿部署工程师 · 原理篇

**[在线阅读](https://enoughnow.github.io/fde-map/)**　·　[全书中文版 EPUB](https://enoughnow.github.io/fde-map/book/complete-zh.epub)　·　[全书英文版 EPUB](https://enoughnow.github.io/fde-map/book/complete-en.epub)　·　[English](README.en.md)

一间阅览室有一百把椅子，门口的计数器显示馆内有九十四个人。新来的读者能坐在哪里？

如果九十四个人都坐着，能看见六把空椅子。如果其中四个人站在书架旁，空椅子就有十把。要是又有三把已经被人预约，读者能选的只剩七把。计算都很简单，困难在于说清楚每个数到底代表什么。

这本书从这里讲起。我们沿着一条信息走下去，看它怎样变成计算机里的数、数据库中的记录和网络中的消息。走到语言模型时，我们再问，系统怎样从资料中找到事实？它为什么可能准确地引用了一句话，却依然答错了问题？

[![第十二章的网页阅读界面，左侧是分层目录，右侧是连续正文](media/foundations-reading.png)](https://enoughnow.github.io/fde-map/#c12)

## 全书六篇

| 篇章 | 主要问题 |
| --- | --- |
| [第一篇　信息与计算](https://enoughnow.github.io/fde-map/#c1) · 1–4 | 现实中的事物如何变成可计算的数据？程序怎样组织和查找它们？ |
| [第二篇　连接与状态](https://enoughnow.github.io/fde-map/#c5) · 5–7 | 一段文字如何抵达另一台机器？两个人同时选中最后一个座位会发生什么？ |
| [第三篇　学习、语言与知识](https://enoughnow.github.io/fde-map/#c8) · 8–13 | 机器怎样从样本中学习？Transformer 怎样利用上下文？检索可以补充什么？ |
| [第四篇　智能体与工具](https://enoughnow.github.io/fde-map/#c14) · 14–19 | 一段生成的文字怎样引起外部变化？工具、MCP、技能和记忆各自起什么作用？ |
| [第五篇　运行中的系统](https://enoughnow.github.io/fde-map/#c20) · 20–25 | 程序运行需要什么资源？系统如何限制访问、应对故障、留下可观察的证据？ |
| [第六篇　证据与判断](https://enoughnow.github.io/fde-map/#c26) · 26–30 | 怎样衡量回答的质量？一个数字变大，什么时候足以说明事情有所改善？ |

想先读一章，可以从[第 12 章《检索增强生成》](https://enoughnow.github.io/fde-map/#c12)开始。它用一则闭馆通知讲清切分、索引、嵌入、余弦相似度、召回、重排和生成。每章附注只列原站网址，正文可以独立阅读。[逐章附注](book/references.csv)提供完整的对应关系。

## 一节正文，还能读到哪里

《原理篇》11.0 把原有 11,440 个专题知识点、190 节主线课、95 个嵌入主题连回正文。展开每节末尾的**本节详解**，先读顺着这一节的问题挑出的几篇，再按兴趣翻看余下的篇目。合计 11,725 篇，每篇都有中文、英文和一至三个附注网址。顺着三十章读时可以直接略过这些入口。

例如，从[大语言模型怎样从前文预测下一个词元](https://enoughnow.github.io/fde-map/#k-a2cacc8fac81)读到[RAG 文档切分与跨页例外](https://enoughnow.github.io/fde-map/#k-n.rag-chunks)，再看[RAG 引用的支持关系](https://enoughnow.github.io/fde-map/#k-n.rag-citations)。每篇都能从标题下直接读到解释。想按领域阅读，可以从目录里的**知识索引**进入 16 个领域、74 个专题和 1,012 个单元。每个专题和单元前都有一段导读。[完整索引](book/index.csv)保留原编号、标题、归属小节和附注地址。

全书版 EPUB 包含主篇与全部详解。只读主篇可选 [中文 PDF](https://enoughnow.github.io/fde-map/book/principles-zh.pdf) 或 [中文 EPUB](https://enoughnow.github.io/fde-map/book/principles-zh.epub)。

## 阅读方式

全书 30 章、168 节、65 幅图、23 张表。中文和英文共用章节位置。电脑上可以收起左栏，手机上轻触左上角查看目录。通过 **EN** 切换语言，在 **Aa** 中开启中英对照、调节字号和纸张颜色。书内搜索支持两种语言。点击插图可以放大。

浏览器在本机记住段落和阅读偏好。使用原网址再次打开可继续阅读，带章节编号的链接会定位到指定章节。首次访问时保持联网，在电子书菜单确认离线状态。外站附注仍需联网。希望单独保存时，可以下载有固定页码的 PDF 或能调整版式的 EPUB。

## 课程和资料库

[旧版课程与资料库](https://enoughnow.github.io/fde-map/materials.html)保留 9.0 的课程、练习、文献、原有记录和 P7 项目。原来的课程链接仍然可用。它们与本书的正文分开浏览。资料库的内容范围、工具和来源见[配套资料说明](COMPANION.md)。

## 本地阅读与核验

仓库中的 `index.html` 内含主篇和插图。详解按专题从 `book/notes/` 读取。要使用全书、全文搜索和离线缓存，请保留整个目录，通过本地静态服务器或 HTTPS 站点访问。无需安装前端依赖。也可以下载全书版 EPUB 离线阅读。

```sh
node tools/verify.cjs
python -m http.server 8080 --bind 127.0.0.1
```

在浏览器打开 [http://127.0.0.1:8080/](http://127.0.0.1:8080/)。`version.json` 列出了离线文件的大小与 SHA-256 摘要。测试脚本会同时检查书和配套资料。浏览器的本地记录详见[隐私说明](PRIVACY.md)。

## 署名与许可

由 enoughnow 策划，采用人工智能辅助撰写和校对。原理图和数值推演用于解释概念。涉及具体产品或协议版本时，请同时核对原始资料。

原创内容允许按[随附许可](LICENSE.txt)学习、复制和原样再分发。修改和发布改编版的权利保留。配套资料中的第三方内容各自适用相应许可，参见[来源说明](来源说明.md)、[逐篇记录](文献出处与许可.csv)和[第三方通知](THIRD_PARTY_NOTICES.txt)。

[反馈勘误](https://github.com/enoughnow/fde-map/issues)时，写明章节编号、语言和需要核对的段落即可。请勿附上账号、客户文件或私人备份。
