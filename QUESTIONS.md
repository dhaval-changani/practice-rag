# Eval set: Claude Platform Docs

Written 2026-11-30, before building retrieval. Keep it fixed so every stage is judged the same way.

- Do not embed or index this file. It contains the answers.
- Score two things separately: were the right sources retrieved, and was the final answer correct.
- Sources are paths inside `corpus/`. Where two are listed, both are needed.

## Single fact

**Q1.** How long can a Message Batch take before it expires?
- Answer: It expires and stops processing 24 hours after it is created.
- Source: `Batches/Create a Message Batch.md`, `Batches/Retrieve a Message Batch.md` (either one)

**Q2.** What is the most requests I can put in one batch?
- Answer: 100,000 (the minimum is 1).
- Source: `Batches/Create a Message Batch.md`

**Q3.** Are batch results returned in the order I sent the requests? If not, how do I match them?
- Answer: Order is not guaranteed. Match on `custom_id`.
- Source: `Batches/Retrieve Message Batch results.md`

**Q4.** What are the rules for the ID I give each request in a batch?
- Answer: Unique within the batch, 1 to 64 characters, only letters, digits, underscore and hyphen.
- Source: `Batches/Create a Message Batch.md`

**Q5.** I want to remove a batch that is still running. What do I have to do?
- Answer: Cancel it first. A batch can be deleted only after it has finished processing.
- Source: `Batches/Delete a Message Batch.md`

**Q6.** I cancelled a batch. Can some of its requests still complete?
- Answer: Yes. It goes into `canceling`, and in-progress requests that cannot be interrupted may finish. It is possible that nothing is cancelled.
- Source: `Batches/Cancel a Message Batch.md`

**Q7.** How many times does the SDK retry by default, and how long does it wait between tries?
- Answer: Two retries (three attempts). It follows `retry-after` if present, otherwise exponential backoff from 0.5 to 8 seconds.
- Source: `Using the API/Claude API errors.md`

## Similar content that is easy to confuse

**Q8.** What is the default and the largest page size when listing agents?
- Answer: Default 20, maximum 100. (Listing batches has default 20, maximum 1000.)
- Source: `Managed Agents/List Agents.md`

**Q9.** How do I get the next page of my message batches?
- Answer: Use the `after_id` and `before_id` cursors, with `has_more`, `first_id` and `last_id` in the response. Not `page` and `next_page`.
- Source: `Using the API/API overview.md`, `Batches/List Message Batches.md`

**Q10.** I hit a spending limit. Which status code will I get?
- Answer: It depends. A spend limit you set for the organization or workspace gives 400. The usage tier's monthly spend cap gives 429. The Claude Code workspace limit can give 429.
- Source: `Using the API/Claude API errors.md`

**Q11.** When updating an agent, what happens to `description`, `metadata` and `skills` if I leave them out, and how do I clear each one?
- Answer: Leaving any of them out keeps it. Clear `description` with an empty string or null. `metadata` is a patch: set a key to null to delete that key. `skills` is fully replaced; an empty array or null clears it.
- Source: `Managed Agents/Update Agent.md`

**Q12.** How can I stop my change to an agent from overwriting someone else's change?
- Answer: Send the agent's current `version` in the update. The request fails if it does not match. Without it, the update is applied anyway.
- Source: `Managed Agents/Update Agent.md`

## Needs more than one document

**Q13.** How much cheaper is batch processing, and how long can a batch take?
- Answer: 50 percent cheaper. It can take up to 24 hours.
- Source: `Using the API/API overview.md`, `Batches/Create a Message Batch.md`

**Q14.** My code catches HTTP 429 errors. Will it also catch a rate limit error that arrives partway through a stream?
- Answer: No. A stream error arrives after a 200 response, so status checks do not match it. Check `error.type`. The SDK does not retry it.
- Source: `Using the API/Handle errors.md`, `Using the API/Claude API errors.md`

**Q15.** Which beta header do the agent endpoints need, and do I have to add it myself when using the SDK?
- Answer: `managed-agents-2026-04-01`. The SDK's beta namespace adds it. Add it yourself only for raw HTTP requests.
- Source: `Using the API/Beta headers.md`

## Documents that disagree or leave something out

**Q16.** Is the `anthropic-version` header required?
- Expected behaviour: Report the conflict. The overview says it is required. The reference pages mark it `optional string`.
- Source: `Using the API/API overview.md`, any reference page, for example `Messages/Create a Message.md`

**Q17.** What is the largest request I can send to the Agents API?
- Answer: 32 MB, from the overview. The size table on the errors page has no Agents row, so retrieving only that page is a miss.
- Source: `Using the API/API overview.md`

## Not answerable from these documents

The correct response is to say the documents do not cover it.

**Q18.** For how many days can I download batch results after the batch is created?
- Not stated. The pages show `archived_at` and `results_url` but give no number of days.

**Q19.** How many requests per minute does the lowest usage tier allow?
- Not stated. The overview defines requests per minute and links to a rate limits page that is not in the corpus.

**Q20.** How do I restore an agent that I archived?
- Not stated. There is a page for archiving an agent, but none for restoring one.
