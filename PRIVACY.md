# FDE 学习地图 11.0 的隐私与离线存储

原理篇把章节位置、段内相对位置、字号、字体、配色和显示语言保存在当前浏览器。可以在页眉的 Aa 菜单清除阅读位置。浏览器历史记录可以保留你打开过的章节链接。书内搜索只在页面中运行，不会把搜索词写入地址，也不向站点提交。下载 PDF 或 EPUB 会在你选择的设备上保存副本。阅读附注中的站外页面需要联网。

The book stores the reading position, text size, typeface, theme and language in the current browser. Use Aa to forget the position. Chapter links can remain in browser history. Search runs locally without adding the query to your address. Files you download stay on your device. Following a note opens the corresponding external site.

“本节详解”和“知识索引”共用当前浏览器中的最近阅读位置，记录包括详解编号、段落和目录展开状态。清除阅读位置时也会清除最近一篇的记录。网站按专题请求静态书稿，全文检索或离线保存可能加载所有专题。这些文件的路径可由托管服务看到。查询词只在浏览器内处理。

Section links and the subject index share local reading history, including the essay, paragraph and expansion state. Forgetting the position also removes the last essay. The site requests static text files by subject. A full-text search or offline installation may load all subjects. The host can see the file paths. The terms you enter are processed in the browser.

## 配套资料库

P7 实训包随网站一同缓存。下载后由你在电脑上手动运行，使用虚构数据和本机进程通信，网页不会自动运行包内程序。

本项目是静态学习网站。直接打开即可学习，无需注册，没有账号服务器、进度同步服务、广告或第三方统计脚本。

- **访问网站**。站点由 GitHub Pages 托管。首次打开和检查更新时，浏览器会请求网页、脚本、图标、课程、文献和许可文件。GitHub Pages 会记录访问者的 IP 地址，详见 [平台说明](https://docs.github.com/zh/pages/getting-started-with-github-pages/what-is-github-pages) 和 [GitHub 隐私声明](https://docs.github.com/zh/site-policy/privacy-policies/github-general-privacy-statement)。
- **学习与缓存**。进度、笔记、答题记录、书签、展开的目录、上次阅读位置和偏好保存在当前浏览器的本地存储。搜索在设备上进行。支持离线功能的浏览器还会缓存本站静态文件。无痕模式、切换浏览器、存储回收或清除站点数据可能导致这些记录丢失。共用设备时建议使用独立浏览器配置。请勿录入个人敏感信息、客户资料、生产数据或密码。
- **P7 的 12 道网页决策题**。浏览器按题号保存最近一次所选选项，供回到上次练习和导出文本使用。该记录独立于课程进度备份。清除网站数据或使用站内重置功能会清除决策记录。
- **P7 电脑实训包**。手动运行后，操作台与模拟服务仅在本机回环地址通信，练习记录与合成凭证写入所选练习目录，默认在 local-data。关闭程序后可自行移除练习副本和导出文件。请勿输入或接入实际业务数据。仅在另行运行 hosted 命令并明确启用付费 API 时，程序才会将符合权限的随包合成题及条款发往 OpenAI。使用者自行管理 API 账号与费用。网页无法启用此选项。
- **岗位练习、现场任务和原 P7 十步案例**。练习与资料面板的筛选、试算值、现场任务的选择、测算输入和交付件草稿仅在当前网页内存中暂存，未写入学习进度备份。刷新页面或关闭标签页会丢失未导出的内容。主动导出时会生成未加密的文本文件，由你自行保存和管理。请仅使用模拟数据。
- **本机讲义**。只有你主动选择文件后，网页才会在当前标签页内核对 PDF 的版本。文件匹配时，网页用本地的 PDF.js 组件按需读取页面，核对原句并显示。本站不会上传文件、文件名或原句，也不会把它们写入进度备份或离线缓存。点“断开”或关闭标签页可结束关联。重新打开页面需重新选择。通过其他应用打开的副本由相应应用管理。
- **分享与复制**。学习链接可包含公开课程、文献或页面编号，不包含笔记、搜索词和作答内容。仅在你操作时调用分享、复制或下载功能。使用系统分享面板时，请自行核对接收方。
- **导入与导出**。仅在你选择进度备份后读取该文件，解析过程在本地完成。导出文件未加密，可能包含笔记和回答，请妥善保管。
- **更正与删除**。在学习页修改笔记与标记，在备份与设置页管理学习记录。清除浏览器对本站的存储还会移除离线副本，并可能影响相同域名下其他站点。删除导出文件需单独操作。
- **站外资源**。“练习与资料”中的视频提供原页链接，不内嵌播放器。打开外部资料、视频或仓库会访问第三方网站，其服务适用各自的隐私规则。可在 [仓库问题页](https://github.com/enoughnow/fde-map/issues) 反馈一般问题，请勿公开私人信息或备份。

## Privacy in brief

This static site requires no sign-in. There is no analytics SDK, advertising or account backend. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) serves the files and logs visitor IP addresses. Course search, notes, answers, preferences, progress and backup processing stay on your device. Supported browsers cache lessons and licensed readings for offline use. The 12 new P7 decision choices persist locally until reset or removal of site data. They are separate from the course backup. The downloadable project writes files to its local exercise directory and uses loopback HTTP. Its separate optional hosted CLI mode can send synthetic questions and bundled passages to OpenAI with explicit opt-in and possible charges. No web action enables it. Earlier field task choices, calculations and the original ten-step P7 drafts stay in page memory only. They are excluded from progress backups. Export a plain text copy before reloading or closing your tab. The outline and last lesson are stored locally. If you choose a PDF, its version is checked locally and PDF.js reads matching pages in the current tab. The app never uploads the file, file name or extracted text. They are excluded from backups and offline caches. Disconnect the handout or close the tab to release it. Browser profiles and devices do not sync. Storage may be evicted. Manage local records in Settings and offline data in your browser. Backups are readable files. Do not enter or share sensitive data. External links, system sharing and public issues are subject to the respective providers’ policies.


## 文献中心

文献中心在当前浏览器内检索。检索词不会写入分享链接。文献详情页的收藏仅保存资料标识，保存在当前浏览器的本地存储中，独立于课程进度备份。点击星标可以取消，清除本站记录也会移除这些收藏。正文阅读、站内收藏和进度使用原来的记录方式。打开外部链接后，由相应网站处理访问请求。
