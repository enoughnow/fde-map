# FDE Learning Map

**[Open the map](https://enoughnow.github.io/fde-map/)** · [Browse by topic](https://enoughnow.github.io/fde-map/#browse) · [Readings](https://enoughnow.github.io/fde-map/#docs) · [简体中文](README.md)

A truck leaves at 20:00. Only 8 of 12 cartons have been scanned at 19:40. A dispatcher asks whether the order can leave today. [Define the decision](https://enoughnow.github.io/fde-map/#learn/n.llm-assistant), then [add a policy, an order and a scan record](https://enoughnow.github.io/fde-map/#learn/n.rag-pack) to see which claims the evidence actually supports.

This bilingual study tool is for developers and implementation consultants preparing for forward deployed engineering. Learn how to turn a customer problem into a working system, verify outcomes and hand it over. No sign-in is required. Use the language icon to select English or bilingual mode.

[![In lesson 108 the learner toggles policy, order and scan records while keeping the main sequence visible](media/desktop.png)](https://enoughnow.github.io/fde-map/#learn/n.rag-pack)

## Pick a starting point

- [Begin the delivery path](https://enoughnow.github.io/fde-map/#learn/ad9bcd4311d6) and follow 190 lessons across 12 units in five stages.
- Study [LLMs](https://enoughnow.github.io/fde-map/#learn/n.llm-basics), [Vibe Coding](https://enoughnow.github.io/fde-map/#learn/n.vibe-coding), [retrieval quality](https://enoughnow.github.io/fde-map/#learn/n.rag-score), [agents](https://enoughnow.github.io/fde-map/#learn/n.agent-loop), [MCP](https://enoughnow.github.io/fde-map/#learn/n.mcp-tools) and [Agent Skills](https://enoughnow.github.io/fde-map/#learn/n.skill-md) as part of the delivery path.
- [Explore 73 specialist paths](https://enoughnow.github.io/fde-map/#browse). Expand a path to see its units and prerequisites, or jump to [Python data analysis](https://enoughnow.github.io/fde-map/#path/frames) and [Git collaboration](https://enoughnow.github.io/fde-map/#path/revision).
- Try the [warehouse scenario](https://enoughnow.github.io/fde-map/#learn/scene.stock) or consider [what happens when an approval becomes outdated](https://enoughnow.github.io/fde-map/#learn/scene.permit).
- [Search the library](https://enoughnow.github.io/fde-map/#search) with Ctrl K or ⌘ K. The share link contains the current destination only.

Version 7.2 keeps every previous card ID in its original relative order and integrates 72 new lessons into the existing path. The 11,725 learning cards cover 11,267 topics, 363 checks and 95 embedded AI and ADP topics. The 407 units, 473 workshops, 48 cases and 8 scenarios are all included. The [ordered inventory](learning-order/03-全部学习项顺序.csv) and [release record](version.json) document coverage.

## Read in context

Open a stage in place, expand a unit and pick a lesson. A side path like [SQL](https://enoughnow.github.io/fde-map/#branch/2-sqlops) unfolds within the same map. On large screens the current lesson stays highlighted beside the text. On a phone, use Outline to return to that position.

Each of the 8,823 cards that previously relied on shared unit readings now has its own bilingual explanation, worked example and source. Open the related reading section to find the earlier attributed excerpts and [395 optional unit prompts](单元延伸问题.csv). Some earlier connections used course relationships and keyword matches. Follow a local citation to inspect the [original paragraph](https://enoughnow.github.io/fde-map/#read/03607eec7dc9cb75/15).

Each new lesson includes a distinct, licensed passage and a reading question under **Technical references**. Try the [MCP roles lesson](https://enoughnow.github.io/fde-map/#learn/n.mcp-architecture). Count the clients behind a single window, then select the excerpt title to see it in context.

All 190 core lessons include a question with an expandable explanation. The 72 new lessons and five existing core lessons each have a hands-on example. These 77 exercises use fictional data and run entirely in the browser. Open **Sample** under an exercise to inspect or save the fixture, such as [retrieval labels](https://enoughnow.github.io/fde-map/#learn/n.rag-score), [MCP message pairs](https://enoughnow.github.io/fde-map/#learn/n.mcp-tools) or [SKILL.md](https://enoughnow.github.io/fde-map/#learn/n.skill-md). No API keys or model subscriptions are needed. [Browse the technical appendix](https://enoughnow.github.io/fde-map/#credits) in lesson order or download the [main path bibliography](主线技术参考附录.csv) and [sources for 8,895 notes](知识点精读与出处.csv).

The [handout page index](课程页码索引.csv) covers 95 topics and the [cross-references](知识点讲义对照.csv) add 923 connections to related lessons. Select matching copies of the 158-page Tencent Cloud AI FDE handout and 276-page ADP FDE handout to view 292 passages in this tab. The public site includes page references and reading advice. The PDF files and their text stay on your device.

## Use offline

If you have version 7.1, use the cloud icon to check for updates and apply the new release. Keep the first visit online. The cloud icon shows storage status. Once it reads “Offline ready”, you can reopen the site in the same browser with all paths, workshops and 180 bilingual readings, including 52 excerpts. The 154 link-only references and 22 video entries need an internet connection.

In Safari on iOS use Share → Add to Home Screen. Chrome on Android offers Install app or Add to Home screen. On desktop, use Chrome or Edge to install, or bookmark the site. Connect on the first standalone launch too. Data may be cleared by your device. [Settings](https://enoughnow.github.io/fde-map/#settings) includes local backup and restore. See [Privacy](PRIVACY.md).

## Run a local copy

Serve the repository root using `python -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000/). Use HTTPS for remote hosting. The site loads static files from its own directory.

Node.js 22 can check the release with `node tools/verify.cjs`. Run `node tools/export-reading.cjs --list` to list included works and `node tools/export-reading.cjs afdfedb702569cd6 reading-export` to export a reading with credits and applicable licenses. No npm dependencies are needed.

## Attribution and reuse

The [original project terms](LICENSE.txt) permit unmodified reuse and redistribution. Permission to distribute modified versions of the original work is reserved. Readings, translations, examples and software dependencies retain their own terms. See the additional registers of [service design excerpts](服务设计短引与出处.csv) and [technical excerpts](技术文献短引与出处.csv). Review [third-party notices](THIRD_PARTY_NOTICES.txt), [per-reading credits](https://enoughnow.github.io/fde-map/文献与逐篇署名.html) and [Atlas permissions](Atlas专项说明.txt).

Explanations, translations and simulated cases include AI-assisted material. Check important decisions against product documentation and the target environment. To [report an issue](https://github.com/enoughnow/fde-map/issues), include the page link and reproduction steps. Never post backups or customer data.
