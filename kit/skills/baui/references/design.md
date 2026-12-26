# Design rules

Read the part about the page you build, then the parts about what is on it. The components already decide sizes, corners, type, colors and breakpoints, so none of that is here.

## An overview

People open it several times a day and ask: **what do I have to do, and is everything all right?**

- Title: a greeting or the name of the place, and at most two controls beside it.
- First the thing to do, even if the task only asks for numbers: something in the data always waits, such as orders to ship. Make it a `Tile` with a `tone`, a number in its title ("3 orders to pack") and the page's one `primary` step.
- Beside it the most important development as a large tile: a `Panel` with `PanelHeader`, the total as a neutral `Metric`, and a `Chart`. Give it `columns={7}` or `{8}` and `rows={2}`.
- **Four numbers are no row of four equal tiles.** The main one leads the chart as its total and has no tile of its own. Give the others a `Sparkline`, different places and mostly `tone="neutral"`.
- Then smaller tiles that each answer one question: who waits for an answer, what sells best, where people come from. Mix the kinds: a list, a ranking, a ring, a `Metric` with a `Sparkline`.
- Last the newest records in a tile over all 12 columns, with four to six rows and a quiet "View all".
- After the thing to do, put a tall tile before the low ones beside it. Give two small tiles `narrow="half"`, so they share a row on phones.
- Leave out what nobody acts on. Six to nine tiles are plenty.

## A list and its items

- Many records that people compare: `DataGrid` over the full width, with a search and one to three filters above it in the same `Panel`. The title of the page names it, so the panel needs none.
- Work that goes one by one: `SplitLayout`. The list shows a picture or `Avatar`, a name and one line. The open item has its title, its actions in an `ActionBar` with one `primary`, then what people need to do the work, then the facts and the history.
- A page with a list of its own needs the room, so the `Sidebar` shrinks to its icons: `collapsed`.
- When every row has the same step, such as "Check in", that button is `secondary`. The `primary` one is the step for all of them, such as "Add a booking".
- The address names the open item. On a wide screen open the first one if the address names none. A phone shows the list first.

## An inbox

- The list starts with a search and a `Segmented` for open and done. Newest first, each row with a name, what it is about in two to four words, and the time.
- Mark who waits for an answer with a dot (`unreadLabel`), a `count` or a `Badge`, and nothing else. If every row has a badge, none stands out.
- Show what a question is about as a `Tile` in the message (`attachments`): the product, the repair, the booking, with its picture if there is one and the facts for the answer. People then answer without looking anything up.
- A heading for each day, the `Avatar` beside what the other person writes, and the time in `meta` without the day.
- Offer two or three short answers above the field when most answers are alike, as a `Cluster` of `secondary` `Button`s. A press puts one into the field.
- The person beside the conversation is one short `Panel`: `Avatar`, name, one line about them, and the two or three things they bought or asked before. What belongs to the open question goes into the conversation instead.
- "Done" takes the conversation out of the list, opens the next one and can be undone.
- Sample data: six or more conversations, and four to six messages over two days in the first ones. Two short messages leave most of the page empty.

## A plan or a schedule

People ask: **who is where, when, and what is still free?**

- `EventCalendar` with `defaultView="week"` and `hours` for the working day. It shows one day on phones. A table with a column for each day breaks there, and people cannot see how long something takes.
- Each person, room or vehicle is one of the `categories`. The names above the plan show or hide them, so there is one plan and not one for each person.
- A press on a free hour starts a new entry at that time, a press on an entry opens it: `onSlotSelect` and `onEventSelect`. Both open the same `Drawer`, so the plan stays in view.
- Say when a time does not work at the field itself, and name what is in the way: "Maya is at Jonas Weber from 14:00 to 15:00". Moving and canceling can be undone in a `Toast`.
- One line below the title says what comes next. For one day with few entries, `WeekStrip` with a `List` is enough.

## A report

People look back: **how did it go, and is it better or worse than before?**

- One `PeriodPicker` beside the title rules the whole page. Every number, chart, table and file below it changes with it. A tile that keeps its own period makes people compare wrong numbers.
- Each number stands beside the same number of days before. Offer whole weeks, so a Saturday is compared with a Saturday.
- The main development is the large chart, with `comparison` for the days before. Then two or three numbers, and one tile for each question: where it comes from (`Breakdown`), when (`Heatmap`), how reliable (`StatusHistory`).
- Last the table behind it, with a `Link` that saves it: `csvHref` takes the same columns and rows.
- Calculate the numbers from one list of days. Then they agree with each other in every period.

## Settings

- One `Panel` per topic, two to five fields in each. Short fields stand side by side in a `Grid`.
- Fields that belong together are saved with one `primary` button at the end of their form. A `Switch` applies at once, so it needs no button, only a `Toast` that says so.
- More fields than fit on the screen: one form for the page and a `sticky` `ActionBar` at its end, only while something is not saved. It says what waits, with one `Button` that drops the changes and one that saves them.
- A page without a sidebar and with one column of fields is a `Shell width="narrow"`. So is an article.
- What cannot be taken back, such as deleting the account, stands last, in a panel of its own.

## A landing page

People have never heard of the product and give it a few seconds.

- **Open** with `Heading level={1} size="display"`: what they get, in at most seven words. Under it one sentence in `Text size="lg"`, then one `primary` link and at most one `quiet` one. Center them with `Stack align="center"`.
- **Show the product right there.** A photo or film if there is one. Otherwise build a real piece of it: a `Bento` of components with believable content, such as this week's plan or an invoice. This is what people remember. It has to work on a phone, too: a week is one day of it there, never a table with eight columns.
- **Explain** in three steps or features. Give each its own `tone` and one icon. If one matters more, make its tile larger.
- **Prove** it with one voice, large: a quote in `Text size="xl"`, a name, a job and a town. One strong voice is better than six cards with stars. Make its tile as tall as the text, and put a number or a small chart beside it.
- **Name the price** in a `Grid` of `Panel`s: name, who it is for, the price in `Text size="xl"`, what is included as a `List` with `variant="checks"`, and one button. Only the plan most people take has a `primary` one and a `Badge`. If they differ in more than about five facts, a `CompareTable` below lists them side by side.
- **Answer doubts** with five questions at most, as `Disclosure`s beside their title.
- **Ask once more** in a wide `Panel` with a `tone` that no step has: a `Heading size="display"`, one sentence and the `primary` link, in a `Stack align="center"`. Ask for no more than an email there, in one `Field`.
- Part the sections with `Stack gap="section"`. Titles of sections are `Heading size="display"`, and they say something: "Three minutes, then it runs", not "How it works".
- Vary the sections. Centered cards five times in a row put people to sleep.

## A form for the public

People come once, on a phone, and want to be done: **what do you need from me, and what do I get?**

- One question per step, three or four steps, and a `Stepper` that says how many are left. A step that is done is a link back. Up to six fields need no steps.
- The answers stay when people go back, and the address names the step, so the back button of the browser works.
- Put choices with their price and length into the open: `Radio` with a `description`, in a `FieldGroup`. No `Select` that hides them. Give each a small picture with `media` if people choose by the look.
- For an appointment, a `Calendar` and the free times of that day beside it, as a `ChipGroup` of radios. Closed days cannot be chosen.
- What they chose so far stands beside the form with the price, and says what happens if they change their mind.
- The button names the next step or the result: "Choose a time", "Book the visit". The last page says what was booked, where the confirmation went and offers the date as a file for their calendar.

## Panels and tiles

- A `Panel` holds what answers one question. A `Tile` says one thing. A `Metric` is one number.
- The parent owns the gap: `Stack`, `Cluster`, `Grid`, `Bento`. Under the `PanelHeader`, more than one thing needs a `Stack`, with a small `gap` within a group and a larger one between groups. What filters the panel stands in its `PanelHeader`.
- No panel in a panel. Rows in a panel are a `List` with `variant="divided"`. On the page itself a `List` stands without a panel around it.
- A tile is as tall as the tallest one in its row. Fill the low ones with a `Sparkline`, a second fact or a step, or give them fewer columns.
- White is the normal tile. Tones are lavender, mint, peach, blue, pink, yellow and sand. `success`, `warning`, `danger` and `info` are for states only.

## Numbers and charts

- A number needs its period and what it is compared with: "Up 17% from the two weeks before". `Metric` prints the arrow and speaks the `label` of its `trend`.
- A `Chart` has one main line and at most one comparison. Use `series` for up to five things people compare, and `variant="bar" stacked` when their sum matters. `null` is a day without a value, `limit` is a goal, and `range` shades the values that are fine, such as a normal pulse. Leave out `max`, `yTicks` and `tick`, because the chart works them out. Shorten its numbers with `formatTick`.
- `summary` says what the chart shows in one sentence, with the period, the total and the best day.
- `Breakdown`: a bar by default, `ring` for two to six parts, `ranked` for five to ten things in order. Put small parts together as "Other" with `tone: "gray"`.
- `Sparkline` shows a direction. Always print the current value beside it.
- `Heatmap` finds busy hours. `Meter` shows how close something is to a limit.

## Tables

- `DataGrid` sorts and pages. Give each column a `slot`, so rows turn into short records on phones: `primary` for the name, `secondary` for one detail, `status`, `amount`, `date`, and `field` for others, which show their name.
- `DataTable compact` is for a few rows without sorting. Mark the cells with `data-cell` and the same words.
- A plan for a week is no table: use `EventCalendar`.
- Six columns at most, and four without `slot` or `data-cell`, because more break on phones. The first one names the row and is a link. Numbers and amounts stand at the end.
- State is a `Badge` with a word. Rows need no buttons if the row opens the record. Otherwise put them in one `Menu`.

## Forms

- Every input is in a `Field` with a visible `label`. A placeholder is an example, never the label.
- Errors stand at the field, say how to fix it and keep what people typed.
- One column for most fields. Two short ones that belong together may share a row in a `Grid`.
- The main button names the result: "Save changes", "Send invoice".

## States

- **Nothing there yet:** `EmptyState` with what will be here and the first step.
- **Nothing found:** keep the filters in view, say so and offer to clear them.
- **Loading:** `Skeleton` in the shape of the content. A `Chart` keeps its size with `aria-busy`.
- **Done:** a `Toast`, with Undo when there is a way back.
- **Failed:** an `Alert` in the place of the content, with a button to try again.

## Dark mode and languages

- `mode="dark"` on `Theme` turns everything. Colors written by hand break it.
- Set `lang` and `dir` on `Theme` and pass every text in that language, also the names only screen readers hear. Format with `Intl`.
- To fit a brand, set `--baui-primary`, `--baui-secondary` and the font in `Theme`'s `style`. The dark main button and the status colors stay.

## Accessibility

- `SkipLink` first, then the navigation, then one `main` with one `Heading level={1}`. Levels follow each other, so a `List` with a `heading` right under the page title takes `headingLevel={2}`.
- When a phone shows only one part of a page, that part still needs a level 1. The detail recipe moves it, the inbox recipe hides one above.
- Name every `Panel` with `aria-labelledby`, and every table, chart, list of tiles and icon button with `aria-label` or a heading. No two of them share a name.
- `Link` goes somewhere, `Button` does something.
- An `Avatar` or picture beside a name has an empty `alt`.
