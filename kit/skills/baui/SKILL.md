---
name: baui
description: Design and build React screens with the BAUI component library (@hir-sh/baui), such as dashboards, admin panels, record tables, inboxes, schedules, reports, booking forms, settings and landing pages. Use whenever code imports @hir-sh/baui, or a page, screen or UI task runs in a project that has it installed.
---

# Build screens with BAUI

The components already look right: spacing, type, corners, colors, dark mode and phones are done. Your work is to decide **what people need here, what comes first and which component says it best**. If you are about to write CSS, look for the component first.

## Set up once

1. `npm install lucide-react @fontsource-variable/dm-sans`. The first has the icons, the second the font. Without the font, everything looks wrong.
2. In the entry file, before the app's own CSS:
    ```ts
    import "@fontsource-variable/dm-sans";
    import "@hir-sh/baui/styles.css";
    ```
3. Add `body { margin: 0; }` and put `Theme` around the app. Every page is one `Shell` right inside it, and then fills the window:
    ```tsx
    createRoot(document.getElementById("root")!).render(
    	<Theme lang="en">
    		<App />
    	</Theme>,
    );
    ```
    `mode="dark"` turns on dark mode, `dir="rtl"` mirrors the page.
4. If people type on phones, add `interactive-widget=resizes-content` to the viewport tag, so the page ends above the keyboard:
    ```html
    <meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content" />
    ```

## Start from a page, not from nothing

Print the recipe that is closest with `npx --no-install baui-catalog recipe <name>`, copy it and change the content. It takes several names, such as `recipe detail frame`. Each one is a finished page in the right look.

| People come to...                             | Recipe         | What it shows                                                                     |
| --------------------------------------------- | -------------- | --------------------------------------------------------------------------------- |
| see how things are and what needs doing       | `overview`     | A `Bento` of tiles: what to do first, one large chart, a few numbers, latest rows |
| find and compare many records                 | `records`      | Search and filters above a `DataGrid`, with an empty state                        |
| work through a list, one item at a time       | `detail`       | `SplitLayout`: the list, and the open item with its actions, facts and history    |
| read and answer messages                      | `inbox`        | `InboxLayout`: the conversations, the open one, who it is with                    |
| one open conversation                         | `conversation` | Messages by day, what they are about, short answers, the person beside them       |
| plan who does what, and when                  | `schedule`     | An `EventCalendar` with a color for each person, and a `Drawer` for one visit     |
| look back at a stretch of time                | `report`       | One `PeriodPicker` that changes every number, chart and table, and the file       |
| change how something works                    | `settings`     | One panel per topic, fields with one save button, switches that apply at once     |
| understand a product they have never heard of | `landing`      | A large title, the product itself, how it works, a voice, prices, questions       |
| choose a plan                                 | `pricing`      | The voice, prices and questions of the landing page                               |
| book, order or apply, without an account      | `booking`      | One question at a time, what they chose beside it, and a page that confirms it    |

The app pages import `frame`, the sidebar and the phone dock around each of them. Some keep a part in a file of its own: `inbox` in `conversation`, `schedule` in `appointment`, `report` in `figures`, `landing` in `pricing` and `booking` in `questions`. Print and copy those too. Keep the frame even if the task names a single screen: the name of the place, the three to five other pages people of this team need, and the count of what waits there. Without it a screen looks unfinished. `landing` and `booking` are for the public, so they have a header instead of the sidebar. If a page mixes two kinds, start from the one people came for.

## Know which component fits

Read [the index](references/components.md) once. It says in one line when to use each component. Then run `npx --no-install baui-catalog show Name Other` with the names of all you use. It prints when another fits better, how to use it well, what to avoid, its props and an example with its data. Do not read the declarations or `catalog.json`.

The choices that decide most about how a page feels:

- **Buttons.** Always write the `variant`, because a `Button` without one is `primary`. `primary` is dark and says "this is the next step". Use it once on a page, and once more in a dialog or a tile that has a step of its own. `secondary` is the choice beside it, and the same step in many rows. `quiet` has no fill, so it is only for extras in panel headers and rows. `danger` is for the button in a `Dialog` that really deletes, never for the one that opens it. Something that goes to another page is a `Link` with the same `variant`, or an `IconLink` if everyone knows the symbol.
- **Showing things.** One number with its change: `Metric`. A number that needs a picture or a step: `Tile`. Things to open: `List`. Things to compare: `DataGrid`, or `DataTable` for a few rows. Facts about one thing: `DescriptionList`. Over time: `Chart`. Parts of a whole or a ranking: `Breakdown`. A plan of days or a week: `EventCalendar`. Work that people move from state to state: `Board`. Two to four offers with the same facts: `CompareTable`.
- **Choosing.** Two to four views: `Segmented`. On or off, at once: `Switch`. Up to about fifteen known values: `Select`. More, or people type: `Combobox`. Quick filters: `ChipGroup`. A question with several controls, such as radios or an address: `FieldGroup` around them. One day: `DatePicker`, or a `Calendar` that stays in view. A few of something: `NumberField`. About how much: `Slider`, or `RangeSlider` from and to. A color or a material: `Swatch`. A password or a code from a message: `PasswordField` and `CodeField`. A stretch of time for a whole page: `PeriodPicker`.
- **Pictures.** One: `Picture`. Several of one thing: `Gallery`, with a full size. A score that others gave: `Stars`, always with how many people voted. `Rating` asks for one.
- **Text to read.** An article, terms or an answer in full: `Prose` around plain HTML, never in an app's panels. Instructions in order: `Steps`. What somebody said: `Quote`. More than three headings: a `TableOfContents` in an `AsideLayout`.
- **Text to write.** With headings, lists, links or pictures, such as an article or a product description: `RichText` from `"@hir-sh/baui/editor"`, after `npm install @tiptap/core @tiptap/react @tiptap/starter-kit`. Show its HTML in `Prose`. What only your app knows, such as a product card, goes into its `tools`. A note without formatting: `Textarea`.
- **Something that stays beside the page.** The order while people pay, the price of a home, the contents of an article: `AsideLayout`. It stays in view while people scroll.
- **Opening more.** Stay on the page whenever you can. `Disclosure` for details, `Popover` for a small extra, `Drawer` for a longer form, `Dialog` only for a question that must be answered. With `open` both need `modal`.
- **Saying what happened.** `Toast` after an action, with Undo. `Status` beside a form. `Alert` only for something that has to stay in view. `Badge` for the state of one row. A number of waiting things is a `count` in the sidebar or a tile, not an `Alert`.
- **Finding the way.** An app: `Sidebar`. A website: `Navbar`. Parts of one record: `Tabs`. Steps of a form: `Stepper`.

## Make it look right

1. **Give it room.** Few things, large, with space around them. When you hesitate between more and less, take less and link to the rest.
2. **One thing leads.** Every screen has one element that is clearly the largest: the title of a landing page, the main chart of an overview, the open item of a list.
3. **Vary the tiles.** In a `Bento` one tile is large and tall, the others are smaller, and two or three have a `tone`. Four equal boxes in a row look like a template. Let every row add up to 12 columns.
4. **Color sits in tiles, pictures and data.** Give a tile a `tone` that fits its topic and leave most tiles white. Two tinted tiles next to each other have different tones. Never color text, borders or buttons.
5. **Show the subject.** Photos and cutouts in `Picture`, `Gallery`, `Tile`, `ListItem` and `ProductList` if the project has them. If not: `Avatar` for people, `IconTile` for things, `Sparkline` and `Chart` for numbers. On a landing page build a small piece of the product from real components. Never use gray placeholder boxes or links to pictures you did not check.
6. **Take icons from `lucide-react`.** `<Icon><Package /></Icon>` gives them the right size and line. Never draw paths yourself.
7. **Fill it with real content.** Names, amounts and dates that could be true and agree with each other: the total is the sum of the rows, the badge counts what the list shows.

## Make it work well

- **Every control does something.** Filters filter, tabs switch, buttons change the page. Leave out what you cannot build.
- **Answer at once.** Change the page first, then say it in a `Toast` with Undo. Ask before only when there is no way back.
- **Keep the address.** What is open belongs in the URL, so the back button, links and reloads work.
- **Plan the other states.** Nothing there yet, nothing found, loading, failed, a very long name, zero.
- **Think of the phone first.** One column, the main step in reach of the thumb. The components do the rest if you add no widths of your own.
- **Write like a person.** Short words that say what happens: "Mark as packed", "Nobody by that name". Sentence case, no exclamation marks, no filler such as "Manage your orders efficiently".

## Finish

1. Run the build until it passes.
2. Run `npx --no-install baui-catalog check` and fix what it lists. It finds what the build cannot: a button that does nothing, a table that scrolls on a phone, a row of tiles with a hole. What it asks you to look at again may stay if you have a reason.
3. Go through [the review list](references/review.md) and fix what it finds.
4. If you can take screenshots, look at 1440 and 390 px and compare with the recipe.

[Design rules](references/design.md) has the details: how to lay out each kind of page, charts, tables, forms, states, languages and accessibility. Read the part about the page you build.
