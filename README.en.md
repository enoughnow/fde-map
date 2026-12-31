# Forward Deployed Engineering · Foundations

**[Read online](https://enoughnow.github.io/fde-map/)** · [English PDF](https://enoughnow.github.io/fde-map/book/principles-en.pdf) · [English EPUB](https://enoughnow.github.io/fde-map/book/principles-en.epub) · [中文](README.md)

A library has a hundred chairs. The counter at the door says there are ninety-four people inside. How many seats can a new arrival take?

If all ninety-four people are sitting down, six chairs are empty. If four are browsing the shelves, ten are empty. Suppose three are reserved for people who have yet to arrive. Now the visitor can choose among seven chairs. Each calculation is easy. The hard part is knowing what each number measures.

The book follows a piece of information from the world into a computer, through a database and over a network. When we reach language models, we ask how a system finds a fact in a collection of documents and how it can quote a source accurately while giving the wrong answer.

[![Cover of Forward Deployed Engineering](media/foundations.png)](https://enoughnow.github.io/fde-map/)

## Six parts

| Part | Questions |
| --- | --- |
| [I. Information and computation](https://enoughnow.github.io/fde-map/#c1) · 1–4 | How do we represent a fact? How does a program organize and find it? |
| [II. Connections and state](https://enoughnow.github.io/fde-map/#c5) · 5–7 | How does text cross a network? What happens when two readers try to reserve the last seat? |
| [III. Learning, language and knowledge](https://enoughnow.github.io/fde-map/#c8) · 8–13 | How can a model learn from examples? What does attention do? What can retrieval add? |
| [IV. Agents and tools](https://enoughnow.github.io/fde-map/#c14) · 14–19 | What connects a sentence to an action? How do tools, MCP, skills and memory fit together? |
| [V. Systems in operation](https://enoughnow.github.io/fde-map/#c20) · 20–25 | What resources does a program need? How do systems control access, tolerate failures and make them visible? |
| [VI. Evidence and judgment](https://enoughnow.github.io/fde-map/#c26) · 26–30 | How can we evaluate an answer? When is a rise in a number evidence of improvement? |

For a self-contained introduction to retrieval, open [Chapter 12](https://enoughnow.github.io/fde-map/#c12) and select **EN**. The chapter follows a question about library hours through segmentation, indexing, embeddings, cosine similarity, retrieval, reranking and generation. Each chapter ends with a few links for further reading. There is also a [source index](book/references.csv).

## Reading

The English and Chinese editions share 30 chapters, 168 sections, 65 illustrations and 23 tables. Use the upper-left menu for the contents on a phone. Select **EN** for English or **Aa** for parallel text, type size and page color. Search covers both languages. Select an illustration to enlarge it.

The browser remembers your paragraph and settings on this device. Opening the home address resumes the book. A chapter link takes you directly there. Stay connected for the first visit and check offline availability in the books menu. External links require a connection. The PDF keeps the print pagination. The EPUB adjusts to your reader.

## Companion library

The [9.0 companion library](https://enoughnow.github.io/fde-map/materials.html) retains the previous courses, reading list, exercises and P7 project in a separate interface. Existing links and saved course progress still work. See the [companion guide](COMPANION.en.md) for details.

## Local use

The file `index.html` contains both editions and all illustrations. Open it directly to read the book. For the full library and offline cache, serve the complete directory over HTTPS or run a local server. No front-end dependencies are required.

```sh
node tools/verify.cjs
python -m http.server 8080 --bind 127.0.0.1
```

Visit [http://127.0.0.1:8080/](http://127.0.0.1:8080/). The verification script checks the book and its companion material. `version.json` lists the sizes and SHA-256 hashes of the offline assets. See [privacy and storage](PRIVACY.md).

## Credits and permissions

Conceived by enoughnow with AI assistance in writing and review. The diagrams and numerical examples illustrate principles. See the original documentation for version-specific details.

The [license](LICENSE.txt) permits study, copying and redistribution of unchanged original material. Rights to adapt and distribute modified versions are reserved. Third-party materials retain their own terms. See [sources](来源说明.md), [individual notices](文献出处与许可.csv) and [third-party notices](THIRD_PARTY_NOTICES.txt).

When [reporting an error](https://github.com/enoughnow/fde-map/issues), please include the chapter, language and passage. Please omit account information, customer files and private backups.
