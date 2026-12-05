# Changelog

From 2.2.0 on, each release is named after the next constellation in alphabetical order. Earlier builds were numbered betas of 2.1.

## 2.21.0 Volans - Light on Big Files
- **Very large documents are skipped**, so the page stays usable next to the Auditor: 15+ scrolls (the Pass / Skip rule) or about 250,000 characters across both documents. The check uses the browser's own text length and comes **before** any heavy work: no labels read, no text models, no detection, no model, no highlights, and everything held from an earlier task is let go.
  - The panel shows a **Large document — skipped** card with the size, the PASS reason ready to copy for the L2 field, and **Analyze anyway** for this task only. The launcher shows the red PASS pill; Auto-Fill does nothing there.
  - While skipped, page changes (another extension redrawing) cost nothing more until the task changes.
  - On a 450,000-character test page: decided in 0.6 s, 44 MB of page memory instead of 74 MB, and no re-analysis while the page kept changing.
- The on-device model is skipped for documents over 80,000 characters (the rules still run): it is the heaviest step.

## 2.20.0 Vela - Fix It
- **Fix wrong labels in one click.** A label on the page that should be another one ("IP Address" on an IPv6 address, "Indian Mobile Number" on a number with no +91) gets **Fix → <right label>**; a label group gets **Fix N**; and a bar under the summary says "N labels on the page should be another one · **Fix all**" (a second click confirms).
  - Uses the site's own edit popup to change the label in one step, with *matching* ticked when the value carries the wrong label in several places (2 popups fixed 3 labels in the test); where the popup cannot change it, the label is removed and the right one applied.
  - Same speed design as Remove: one pass per value, 20 ms checks, one analysis at the end, pauses while the Auditor is labeling.
  - Only sure findings (not "Check it"), never a value answered Not PII / Keep, and the reviewer's own pick (Changed by you) wins over the detected type. The fixes are not learned as the reviewer's answers, and Remove can undo them.

## 2.19.0 Ursa - Clean Up
- **Remove / Remove all** for labels our automation put on the page. Labeled ✓ shows "N labels put by Auto-Fill · Remove all" (a second click confirms), **Remove N** on each label group and **Remove** on each value. Only labels Auto-Fill, Fill or Auto-Apply applied are offered; the reviewer's own labels are never touched, and removing them teaches nothing ("not PII" is not learned).
  - Fast where the Auditor's "fix all" is slow: one pass per distinct value with the site's *matching* box ticked (40 labels on 6 values = 6 popups, not 40), popups checked every 20 ms instead of fixed 0.6–0.9 s waits, no full page re-scan between items (one analysis at the end), no debugger clicks. Pauses while the Auditor is labeling.
  - Which labels were ours is kept per task in the extension's own storage (hashes only), so a page reload does not forget them.
- **Message-IDs are not e-mails:** `Message-ID: <CANp-…@mail.gmail.com>`, In-Reply-To, References, Content-ID (also when the header wraps onto the next line) are never detected or labeled as an Email Address.
- **Phone labels on the Golden set follow the number:** no country code → **Contact Number**; +91 / 0 / 91 in front → **Indian Mobile Number**; another +code → **International Phone Number**. Plain "Contact Number" no longer turns into International Phone Number, dummy numbers are dropped on both label sets, and an old answer cannot switch a phone's label.
- **Specific labels on the Golden set:** a family label where a type has its own label ("IP Address" on an IPv6 address) is flagged — "use IPv6 Address" — instead of passing as correct, and a remembered family label no longer replaces the detected type (Public IPv4 / Private IP / IPv6 Address stay).

## 2.18.0 Taurus - Good Neighbour
Works side by side with the **PeakTalent Auditor** extension, faster, and with a cleaner panel.
- **The Auditor's suggestion marks are no longer read as labels.** It wraps words in its own `<span class="pt-tag" data-label="…">`; the label auto-detection picked those up as the platform's labels ("48 labels, 0 annotations"), missed the real ones, and could learn "not PII" when the Auditor cleared its marks. Only the platform's own labels are read now (`core/coexist.js`).
- **No lag from its rewrapping.** The Auditor unwraps and rewraps its marks whenever the page changes; those changes no longer trigger a re-analysis, only one quiet highlight redraw after the page settles.
- **Auto-Fill, Fill and Auto-Apply wait while the Auditor's "Label all" runs** ("Waiting for the Auditor…"), so the two never fight over the site's label dialog.
- **Faster panel:** a lighter blur (it was re-painted every time the page under it changed), rows off screen are not laid out, and transitions are limited to what changes.
- **Prettier:** label groups carry their label's colour (a strip, a tinted header), Fill buttons are tinted with their label's colour, quieter status pills, calmer section cards, and "Changed by you ↺" set apart with a dashed edge.
- Labeled ✓ Fill labels only the places still unlabeled again (re-applying over a real label would duplicate it).

## 2.17.0 Sagittarius - Keep Is Keep
- **Keep (not PII)** / **Keep all** under *Redacted, but is it PII?* now means "leave it alone": the value is never labeled, not even Overscrubbed, by Auto-Fill, a group Fill or the value's Fill, and it stays that way after a re-analysis. Before, Keep there meant "the original was not PII", so Auto-Fill still labeled it Overscrubbed. Press Keep again to undo it.
- To label one as Overscrubbed, use its **Fill** (it no longer records a Keep).
- Tip: after reloading the extension, refresh the Peak Talent tab too. Until then the tab runs the old build (the panel footer then shows "vdev").

## 2.16.0 Reticulum - Real Labels
- **Fill in Labeled ✓ works for every group and value.** It labels every place the value appears through the site's own dialog, also where a label already shows: marks drawn by another extension look like labels but are not saved on the platform. The count is every place, so the button no longer comes and goes.
- A notice warns when the page shows more labels than the platform counts ("The page shows 48 labels, but the platform counts 0 annotations").
- A value inside a snake_case name (`_exotel_call_sid`) can be labeled there: `_` now separates words for Auto-Fill and Fill.
- **An email on the right is labeled Email Address, never Overscrubbed**, even when the original was not detected as an email (`Delivered-To: abhishek@growthx.club` → `ravindra@delttechast.club`). The same for IFSC codes. A split email gets one label.

## 2.15.0 Pegasus - Soft Breaks
- Email source (`.eml`, quoted-printable) cuts long lines with an `=` at the line end, and the two documents cut the same words in different places (`c=` / `ellpadding` on the left, `ce=` / `llpadding` on the right). Words are now rejoined across those breaks and across any `=` before comparing, so these are no longer Overscrubbed or *Unknown text*. A real change next to a break is still flagged.

## 2.14.0 Orion - Equals Kept
- A word that differs from the original only by an `=` sign added, dropped or moved (`color` → `colo=r`, `profile` → `profile=`) is not Overscrubbed any more: no mark, no Auto-Fill label.
- **Labeled ✓** groups and values get **Fill** too: it labels the places the same value appears that are still unlabeled, with the same label. A group with nothing left shows *All labeled ✓*. Overscrubbed ✓ marks are left alone.

## 2.13.0 Norma - Format and Fill
- **Entity Marking guide:** an email, phone number or IFSC code that the right side replaced, but with a value that keeps the format (`abhishek@growthx.club` → `rahul@zenvo.club`), is labeled, valid or not. It shows under *PII still visible* as "Scrubbed, still an email / phone / IFSC". Gibberish replacements (`xk2@@`, `[EMAIL]`, `XXXX`) are still left alone. A kept `+91` group is part of the phone label.
- **Emails are no longer mistaken for links.** An email ending in `.com`, `.in`, `.co`… was treated as a partly scrubbed link, so Auto-Fill and Fill skipped it (and could suggest URL/Link). Emails now get their Email Address label.
- **Fill on every value and every label group** in the panel: one click labels that value (or group) on the page now. It counts as a "yes" for values not answered yet, and it also labels "Possible PII" values that Auto-Fill only asks about.
- **Keep / Not PII really stick.** Answers are kept by value, not by the finding's id (which changed on every re-analysis, e.g. after Auto-Fill), so a kept value is never labeled by Auto-Fill, a group Fill or a value Fill.
- **Changed by you:** a value answered differently from the tool (Not PII, or another label) leaves its group at once and is listed in a new section at the end, grouped by what it is now. Each one has **Fill** (for a label), **Undo** (back to what the tool found) and **Change…** (another label, or Not PII). A value given another label is filled with that label everywhere.

## 2.12.0 Monoceros - Keep Means Keep
- A value answered **Keep (not PII)** in the panel is never labeled by Auto-Fill, the group Fill buttons or the hover card, at every place it appears, whichever check found it. The answer counts from the click, even when it could not be saved to learning.
- A value answered **Redact (PII)** is never labeled Overscrubbed.

## 2.11.0 Lyra - Take or Pass
- A small pill beside Auto-Fill gives one verdict for the whole task, from the team’s *Task Review: Pass / Skip Guidelines*: green **TAKE** (review and annotate it) or red **PASS** (skip it).
- PASS when there are no annotations, only Overscrubbed ones with no PII still showing, or the document is 15+ scrolls long. TAKE when there is any genuine PII/BII.
- Hover shows the reason and counts; clicking a PASS copies the skip reason for the L2 field. Sampling Imperfection is left to the reviewer.

## 2.10.0 Indus - Word by Word
- Overscrubbed text longer than three words (a scrubbed sentence) is labeled one word at a time, by Auto-Fill and the hover card, so the trained model learns word boundaries. Names and short phrases stay one label.
- The hover card labels a small word ("the", "and", "for", "your"…) without *Annotate matching entries*, and shows the original word under the original sentence.
- A scrubbed word that happens to be a web suffix ("mom") is still labeled inside a scrubbed sentence.

## 2.9.0 Hydra - Whole Values
- Auto-Fill and the hover card's Auto-Apply give a multi-word value one label: "the information" is one Business Name, "Pbs Uymm" one Overscrubbed, not one label per word.
- A value is split only where it breaks onto a new line. If part of it is already labeled, each remaining run of words gets one label beside it, so labels never nest or overlap.

## 2.8.0 Gemini - Image Links
- Links that end in an image file (`.jpg .jpeg .png .webp .gif .svg .tif .tiff .raw`, also before `?…` / `#…`) are no longer tagged as URL/Link or Auto-Filled.

## 2.7.0 Fornax - Guide Rules
- Brought the rules in line with the *PII / BII Annotation Guide*.
- **New credential types**, with a label in both label sets:
  - Card ID (Golden: Payment Card Number)
  - SSH Key (Golden: Generic API Key)
  - Cloud Account ID
  - VPC ID
  - Invocation ID
  - Transaction ID (bank, UTR, blockchain)
- **Date of birth is now PII** (Date / Date of Birth). Plain dates stay out of scope.
- **Private IP addresses are now PII** in every project.
- AWS account IDs under `_account_id`, `accountId` and `…OwnerId` are labeled Credentials. Ordinary `…_id` record numbers are still ignored.
- "My username is …" is recognised.
- An ID changed on the right but keeping its prefix (`card_1Nq…` → `card_7Pb…`) counts as redacted.

## 2.6.0 Eridanus - Match All
- The hover card's **Auto-Apply** ticks *Annotate matching entries*. The main Auto-Fill does not.

## 2.5.0 Draco - Scrubbed Links
- A link changed anywhere on the right counts as redacted, with no URL/Link suggestion.
- A name replaced by another name counts as redacted, even a lone first name.

## 2.4.0 Cassiopeia - Form Links
- Links with template fields in the query (`…/viewform?entry.1={email}`) are real links. Template links (`https://{domain}/…`) and whitelisted links are no longer Auto-Filled.
- A closing `}` that belongs to the link stays in the label.

## 2.3.0 Bootes - Whole Value
- **Auto-Apply** labels every word of a value ("New York" → both words).

## 2.2.0 Andromeda - Dates
- A changed date, month or year is Overscrubbed. A changed date of birth is redacted correctly.
- Release codenames replaced beta numbers, with a codename chip in the panel footer and on the options page.

## 2.1 betas
| Build | Change |
|---|---|
| beta 19 Remember Keep | A "Not PII" answer is remembered on the click itself |
| beta 18 Leave Scrubbed | A value replaced on the right is done, business names included |
| beta 17 Offscreen | Detection runs off the page again (offscreen engine fix) |
| beta 16 Speed | Page-freeze fixes on large tasks, model thread cap, quieter page watcher |
| beta 15 Group Fill | Per-group Auto-Fill; short-word over-scrub fix |
| beta 14 One List | Label check and redaction check merged into one review list; Add sheet and select restyle |
| beta 13 Glass | Frosted-glass black-and-white UI |
| beta 12 Auto-Apply | Click-to-apply card on marked words |
| beta 11 Cloud | Optional team sync, IndexedDB memory, offscreen engine, Public Suffix List |
| beta 10 Golden | Golden project label set (80 labels) |
| beta 9 | Scrubbed names in record fields, account IDs, Auto-Fill reliability, coloured right-side marks, draggable launcher |
