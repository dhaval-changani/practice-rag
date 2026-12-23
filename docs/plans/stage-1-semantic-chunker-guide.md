# Writing the semantic chunker (Learning Mode: you implement, prose only)

Updated 2026-12-01 for the Claude Platform Docs corpus. The earlier version described the old Confluence `.doc` files. Those are gone from `corpus/`.

## Context
This is the second half of the Stage 1 comparison in `docs/plans/stage-1-chunking-comparison.md`. The fixed-size chunker in `fixed-chunking.ts` is the baseline. The stub is `src/chunking-pipeline/semantic-chunking.ts`. The test questions are in `QUESTIONS.md`.

"Semantic" can mean two things:
- **Structural chunking:** split on the document's own structure (headings, list items). Build this one now.
- **Embedding-based chunking:** split where the meaning of neighbouring sentences shifts. That needs embeddings, so it waits for Stage 2.

## What the corpus is now
Counted on 2026-12-01 across all 17 files, in 4 folders (Batches, Managed Agents, Messages, Using the API):
- Every file is Markdown, not a Word or web archive file. It starts with a short block between two `---` lines giving the title, the web address and sometimes a description.
- Headings: 13 `#`, 86 `##`, 34 `###`. Nothing deeper.
- Sections (the text under one heading): 150 in total. The median is 75 words. The largest is 16,766 words. 19 are over 500 words and 4 are over 10,000.
- Those huge sections are all the "Body parameters" or "Returns" part of the API reference pages (Create a Message, Count tokens, Create a Message Batch, Retrieve Message Batch results). Each is one deeply nested bullet list of field descriptions.
- The guide pages (the four in "Using the API") are the opposite: normal prose sections of 100 to 1,600 words.
- 117 fenced code blocks (234 fence lines), mostly indented inside tab groups. 167 table rows. Some pages use custom tags such as Note, Warning, Tabs and CardGroup.

## What changes from the old guide
1. **Reading files.** The old code unpacked a web archive and parsed HTML with cheerio. The new files are plain text, so none of that is needed. Reading the file as text is enough. This also means the fixed chunker's cheerio step is now wrong: it would treat the angle-bracket tags in the text as HTML and could strip real content. Decide how the baseline should clean text, and use the same cleaning for both chunkers so the comparison is fair.
2. **Finding files.** `getFiles` only looks at the top folder and only at `.doc`. It needs to walk the four subfolders and match `.md`.
3. **File name.** Chunks currently carry the name from the web archive. Use the path relative to `corpus/` instead, for example Batches/Create a Message Batch.md. That is exactly what `QUESTIONS.md` uses, so you can check retrieved sources by eye later.
4. **The first-block metadata.** Strip it out of the text you chunk, and keep the title and web address in the chunk's `meta`. The web address is the natural citation for Stage 5. If you leave the block in the text, every file's first chunk starts with noise.

## The core idea: keep the structure until the end
Unlike the fixed chunker, you must not flatten the file to one string first. Read it line by line, in order, and decide the boundaries while you can still tell a heading from a paragraph, a list item or a code line.

## The algorithm, in words
1. **Track an open section.** Keep the current heading path (for example Create Agent, then Body parameters) and the text gathered so far.
2. **On a heading line** (one or more `#` followed by a space, outside any code block): close the open section and emit it. Then update the path. A `##` replaces any earlier `##` and everything below it, but keeps the `#` above it.
3. **On any other line:** add it to the open section.
4. **At the end of the file:** emit what is still open.
5. **Text before the first heading** becomes its own section. For most files it is empty, so skip empty sections rather than emitting them. API overview is the exception: it has real text before its first heading.

## Pitfalls specific to this corpus
- **Comments inside code blocks look like headings.** 16 lines inside code blocks start with `#`. Track whether you are inside a fenced block, and ignore heading-like lines there. Fence lines can be indented, so check the line after trimming leading spaces. In this corpus those comment lines are indented, so also requiring the `#` at the very start of the line would have worked by luck. Do not rely on that.
- **Unclosed fences.** A missing closing fence would swallow the rest of the file as code. A cheap safeguard: count the open and close fences per file and report any file that ends inside a block.
- **Code blocks should not be split in the middle.** They are also meaning-heavy: the Handle errors page is mostly about what the examples catch.
- **Tables** are lines starting with a vertical bar. Keep a table together with the sentence above it. The size and header tables answer several of your questions (Q8, Q17).
- **Custom tags** such as Note and Warning sit on their own lines. Decide once whether to keep them, and write down the decision. Dropping them loses the warnings; keeping them adds noise. Either is fine.
- **Links** are long. A line of markdown link syntax can be mostly address. Decide whether to keep the address in the chunk text, because it will affect embeddings in Stage 2. This is an observation to make, not something to fix now.

## The size problem is the main event
Splitting only at headings gives very uneven chunks here. Typical guide sections are 100 to 1,600 words, while four reference sections are over 10,000 words each. A chunk that large is useless for retrieval: its embedding would be an average of hundreds of unrelated fields.

Work in two passes, as before:
1. **Pure version, no size control.** Run it, then write down the smallest, median and largest chunk in words, and which files the biggest chunks come from. That unevenness is one of the Stage 1 observations, and a cap would hide it. Expect the maximum to be the Create a Message Batch page.
2. **Then add size handling as its own step.** For an oversized section:
   - Split at the top-level list items first (lines starting with a dash at the left edge). Each item is one field of the API.
   - Some single items are still huge. In Create a Message Batch, one item, the list of requests, holds 16,766 words. So splitting must go one level deeper, on the indented list items, and keep going until pieces are small enough.
   - Whatever you split, carry the **path of parent fields** into each piece (for example Body parameters, then requests, then params). A fragment such as "Defaults to 5m" means nothing without knowing which field it describes.
   - Never split in the middle of a code block, a table or a single list item's own text if you can avoid it. If a cap forces it, split at a sentence end.
   - Choose a cap in words and note why. 300 to 500 is a reasonable first guess. Try two values and compare the results on your questions.
   - **Tiny sections** (many are one or two lines, such as Headers on the batch pages): either merge into the next sibling or keep them and note how they behave in retrieval.

## Heading context and metadata
A chunk that says "Omit to preserve; send an empty array to clear" is useless without its heading path. Two places to keep context:
- **In the chunk text.** The heading path and file title go at the start, so they are embedded with the body in Stage 2. This is what helps questions such as Q8 (agents versus batches page size), where several pages share near-identical wording.
- **In `meta`.** Use it for tracing: path, title, web address, heading path.

You can do both. If you add fields to `Chunk` in `chunk.ts`, the fixed chunker shares the type. Under `exactOptionalPropertyTypes` you must either make the new fields optional or give each strategy its own meta shape. Also remember `meta.index` means a word offset for the fixed chunker but would mean a section number here.

## Wiring problems you will hit before the chunker runs
- **`runPipeline` in `index.ts`:** the `else` branch runs for the semantic strategy and also when a fixed-strategy file has no content. It also reads the file name from a value that might be missing, and passes possibly missing content to a parameter that requires text. The type check should already flag this. Handle empty files first with an early return, then choose the strategy.
- **Parameter types differ.** The fixed chunker accepts text or a buffer; the semantic one accepts only text. Once files are read as plain text, make both accept the same thing.
- **The semantic chunker never runs yet.** `src/index.ts` creates the pipeline without a strategy, so it uses the default, fixed.
- **`getFileBody`** returns the old archive result type. It will become a plain read of the file.

## How you will know it works
- It runs over all 17 files without errors, and no file ends inside an unclosed code block.
- No chunk crosses a heading boundary, and text before the first heading is kept.
- Total words across all chunks roughly match the total of the cleaned source text, which catches dropped or duplicated text. Compare against the cleaned source, not against the fixed chunks, because their overlap counts some words twice.
- For these questions you can point to one chunk (or a few, for the cross-document ones) that holds the whole answer, together with its heading path:
  - Q2 (the 100,000 request limit)
  - Q4 (rules for request IDs)
  - Q5 (deleting a running batch)
  - Q12 (the version check on update)
  - Q17 (the 32 MB Agents limit, in the overview's size table)
- You have written the minimum, median and maximum chunk size in words in `LEARNING.md` as the Stage 1 observation, before and after size handling.
