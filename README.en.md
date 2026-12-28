# FDE Learning Map

**[Open the map](https://enoughnow.github.io/fde-map/)** · [Browse by topic](https://enoughnow.github.io/fde-map/#browse) · [Readings](https://enoughnow.github.io/fde-map/#docs) · [简体中文](README.md)

A single order has two shipments and three payments. Why does a join return six rows? [Work through this example](https://enoughnow.github.io/fde-map/#learn/a1164052dc0a), follow a branch into SQL, and return to the delivery problem.

This bilingual study tool is for developers and implementation consultants preparing for forward deployed engineering. Learn how to turn a customer problem into a working system, verify outcomes and hand it over. No sign-in is required. Use the language icon to select English or bilingual mode.

[![FDE 7.1 desktop learning map](media/desktop.png)](https://enoughnow.github.io/fde-map/)

## Pick a starting point

- [Begin the delivery path](https://enoughnow.github.io/fde-map/#learn/ad9bcd4311d6) and follow 118 lessons across 12 units in five stages.
- [Explore 73 specialist paths](https://enoughnow.github.io/fde-map/#browse). Expand a path to see its units and prerequisites, or jump to [Python data analysis](https://enoughnow.github.io/fde-map/#path/frames) and [Git collaboration](https://enoughnow.github.io/fde-map/#path/revision).
- Try the [warehouse scenario](https://enoughnow.github.io/fde-map/#learn/scene.stock) or consider [what happens when an approval becomes outdated](https://enoughnow.github.io/fde-map/#learn/scene.permit).
- [Search the library](https://enoughnow.github.io/fde-map/#search) with Ctrl K or ⌘ K. The share link contains the current destination only.

Version 7.1 retains all 407 units, 11,195 topics, 363 checks, 95 embedded AI and ADP topics, 473 workshops, 48 cases and 8 scenarios from version 6.0. The [ordered inventory](learning-order/03-全部学习项顺序.csv) and [release record](version.json) document coverage.

## Read in context

Open a stage in place, expand a unit and pick a lesson. A side path like [SQL](https://enoughnow.github.io/fde-map/#branch/2-sqlops) unfolds within the same map. On large screens the current lesson stays highlighted beside the text. On a phone, use Outline to return to that position.

Each lesson pairs an explanation with two attributed excerpts, a reading strategy and a practical check. Each card has a reading from an external publication, either specific to that lesson or labeled as a [shared unit reading](专题单元共读.csv) with a question for the group. External material, course excerpts and Atlas workshops are labeled separately. Some related passages are selected by course relationships and keyword matches. Follow the title to check the [source paragraph](https://enoughnow.github.io/fde-map/#read/03607eec7dc9cb75/15). [Reading times](阅读指引.csv) assume about 200 English words or 360 Chinese characters per minute, excluding code and exercises.

The [handout page index](课程页码索引.csv) covers 95 topics. Select your own matching copy of the 158-page Tencent Cloud AI FDE handout or 276-page ADP FDE handout to see associated passages in this tab. Neither the PDFs nor these 104 local passages are distributed on the website. The course and page references work without the files.

## Use offline

Keep the first visit online. The cloud icon shows storage status. Once it reads “Offline ready”, you can reopen the site in the same browser with all paths, workshops and 180 bilingual readings, including 52 excerpts. The 154 link-only references and 22 video entries need an internet connection.

In Safari on iOS use Share → Add to Home Screen. Chrome on Android offers Install app or Add to Home screen. On desktop, use Chrome or Edge to install, or bookmark the site. Connect on the first standalone launch too. Data may be cleared by your device. [Settings](https://enoughnow.github.io/fde-map/#settings) includes local backup and restore. See [Privacy](PRIVACY.md).

## Run a local copy

Serve the repository root using `python -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000/). Use HTTPS for remote hosting. The site loads static files from its own directory.

Node.js 22 can check the release with `node tools/verify.cjs`. Run `node tools/export-reading.cjs --list` to list included works and `node tools/export-reading.cjs afdfedb702569cd6 reading-export` to export a reading with credits and applicable licenses. No npm dependencies are needed.

## Attribution and reuse

The [original project terms](LICENSE.txt) permit unmodified reuse and redistribution. Permission to distribute modified versions of the original work is reserved. Readings, translations, examples and software dependencies retain their own terms. See the additional registers of [service design excerpts](服务设计短引与出处.csv) and [technical excerpts](技术文献短引与出处.csv). Review [third-party notices](THIRD_PARTY_NOTICES.txt), [per-reading credits](https://enoughnow.github.io/fde-map/文献与逐篇署名.html) and [Atlas permissions](Atlas专项说明.txt).

Explanations, translations and simulated cases include AI-assisted material. Check important decisions against product documentation and the target environment. To [report an issue](https://github.com/enoughnow/fde-map/issues), include the page link and reproduction steps. Never post backups or customer data.
