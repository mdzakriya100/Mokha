# Design system

Last updated: 26 December 2026. Styles are in [design.css](design.css), which loads last. Shared pieces are functions in [ui.js](ui.js). Use these before writing new markup.

## Colours

| Token | Use |
|---|---|
| `--mk-brand`, `--mk-hover` | Main buttons, links, current page, chart bars |
| `--mk-ink`, `--mk-muted` | Text and secondary text |
| `--mk-canvas`, `--mk-wash`, `--mk-line` | Page background, light blue fill, borders |
| `--mk-ok`, `--mk-okwash` | Verified and successful only. Tests reject green elsewhere |
| `--mk-warn`, `--mk-warnwash` | Waiting for review |
| `--mk-bad`, `--mk-badwash` | Rejected, suspended, hidden, errors |

Colour never carries meaning alone. Every badge and message also says it in words.

## Components

| Component | How to use it |
|---|---|
| Header, phone menu | `drawHeader()`. On phones the same menu sits at the bottom of the screen |
| Footer | `drawFooter()`. Link only to pages that exist |
| Dashboard and sidebar | `shell(nav, body)` with `candidateNav`, `deskNav` or `staffNav`. The sidebar becomes scrolling tabs on small screens |
| Page heading | `bar(title, actions)`. One main heading per screen |
| Breadcrumbs | `crumbs(['Jobs','browseJobs()'], ['This page'])` |
| Status badge | `badge(status)`. Add new statuses to `tones` |
| Buttons | `btn(label, action, 'primary')` for the main action, `'outline'` for others |
| Job card | `listing(job)` |
| Homepage section | `homeSection(id, title, body, action)`. Counts come from open jobs only |
| Small job card | `jobTile(job)`, inside `tiles(jobs)` |
| Job type labels | `tagPills(job)` |
| Company card | `companyCards(search)` |
| Applicant card | `showPipeline(stage)`, with `.person`, `.avatar` and `.dayList` |
| Statistics | `statRow([[number, label]])`. Real data only |
| Chart | `stageChart(rows, title)`. One colour, every bar labelled, hidden when there is no data |
| Table | `dataTable(name, rows)`. Rows become labelled cards on small screens |
| Filters | `filterFields()` in [job-search.js](job-search.js). Sidebar on wide screens, dialog on phones. Add new ones to `matches` and `panelFilters` too |
| Job facts and text | `jobFacts(job)` and `jobText(job)` in [job-details.js](job-details.js). Show only what the employer gave |
| Paging | `loadMore()` with a "Load more" button |
| Forms and confirmation | `form(title, fields, submitLabel, action)`. Shows errors inside the dialog |
| Step form | `stepBar(id, names)`, `showStep(id, names, step)` and `paneReady(pane)` in [profile.js](profile.js). One pane per step in one form. Save with `saveDraft` |
| List of details | `infoList([[label, value]])` |
| Check boxes | `ticks(title, prefix, values, chosen)`, read with `ticked` |
| Toast | `note(text)`, `note(text,'ok')` or `note(text,'error')` |
| Loading | `skeleton(count)` |
| Empty or failed | `emptyState(icon, title, text, actions, failed)` |

## Rules

- Never show an empty result while data is still loading. Use a skeleton.
- Every empty or failed state explains what happened and offers a next step.
- Escape user text with `esc()`. Never put user text inside an `onclick`. Pass an ID instead.
- Text contrast is at least 4.5 to 1, or 3 to 1 for large text.
- Every control has a name, a visible focus ring and a height of at least 24 pixels.
- No fake companies, jobs, numbers or testimonials.

## Screen sizes

| Width | Layout |
|---|---|
| Up to 740 px | Bottom menu, single column, Apply button stays in reach |
| 741 to 860 px | Top menu, dashboard sections as tabs |
| 861 to 1000 px | Sidebar, tables as cards |
| Over 1000 px | Sidebar and full tables. Content stops at 1140 px |

## Checks

`design-ui-test.mjs` runs in CI. It renders 55 screens at 320, 390, 768, 1366 and 1920 pixels with fictional data. It checks sideways overflow, main headings, contrast on solid backgrounds, control size and names, plus loading, failure, keyboard use, homepage, filters, sorting and the job page. To save screenshots, run `node design-ui-test.mjs <folder>`. To split the work, add `1/2` in one run and `2/2` in another.

Not covered: contrast over gradients, screen readers, Safari, Firefox and real phones.
