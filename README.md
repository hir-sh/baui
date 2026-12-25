# BAUI

**Beautiful, accessible React components for admin dashboards.** BAUI brings the Forma design language to React 19 and TypeScript. It builds on native HTML, themes through CSS tokens, and ships a catalog that AI coding agents can query.

[![Quality](https://github.com/hir-sh/baui/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/hir-sh/baui/actions/workflows/quality.yml?query=branch%3Amain)
[![Latest release](https://img.shields.io/github/v/release/hir-sh/baui?label=release&color=8056e7)](https://github.com/hir-sh/baui/releases/latest)
[![React 19](https://img.shields.io/badge/React-19-8056e7)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-8056e7)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-8056e7)](LICENSE)

<picture>
	<source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.webp" />
	<img alt="Dashboard of a furniture shop built with BAUI: orders to pack, sales, a customer's question, stock and today's appointments on tiles, with the navigation at the side." src="docs/images/dashboard-light.webp" />
</picture>

## Why BAUI

<picture>
	<source media="(prefers-color-scheme: dark)" srcset="docs/images/phone-dark.webp" />
	<img align="right" width="230" alt="The same dashboard on a phone, with the navigation in a bar at the bottom." src="docs/images/phone-light.webp" />
</picture>

- **One design language.** Every component follows [Forma](ref/design-rules.md): soft panels, pastel metrics, generous spacing and one consistent type scale, from phone to wide desktop.
- **Accessible by default.** Native buttons, links, form controls, `<dialog>`, popovers and `<details>` do the work, so keyboard, focus and screen reader support come from the browser. Native actions such as opening a dialog work even without JavaScript.
- **Tested in real browsers.** Every component runs in seven browser profiles across Chromium, Firefox and WebKit, including forced colors, with an axe accessibility scan in every test.
- **React 19 and TypeScript.** Components pass native props and refs through to the element and ship strict types. The package is ESM, renders on the server and has no runtime dependencies besides React.
- **Themes through tokens.** Colors, type, spacing and shapes are CSS custom properties in a `baui` cascade layer. Override a token or write plain CSS. Your styles win without specificity battles.
- **Dark mode, RTL and any locale.** Switch the palette with one prop. Layouts use logical properties, and every visible text and accessible name comes from your app.
- **Ready for AI agents.** A catalog generated from the type declarations describes every export. Agents read it through a CLI or a built-in MCP tool instead of guessing props.

<br clear="right" />

## Install

BAUI is published as `@hir-sh/baui` on the GitHub Packages npm registry. GitHub Packages asks for a token on every install, even for public packages, so set up access once per machine or CI job:

1. Create a [personal access token (classic)](https://github.com/settings/tokens/new?scopes=read:packages&description=Install%20BAUI) with only the `read:packages` scope. GitHub Packages does not accept fine-grained tokens.
2. Add an `.npmrc` beside your `package.json`. It sends `@hir-sh` packages to GitHub and reads the token from an environment variable, so the token stays out of your repository:

    ```ini
    @hir-sh:registry=https://npm.pkg.github.com
    //npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
    ```

3. Export the token and install BAUI with React 19. npm reads the same `.npmrc`, so `npm install` works too.

    ```sh
    export GITHUB_PACKAGES_TOKEN=<your token>
    pnpm add @hir-sh/baui react react-dom
    ```

In CI, store the token as a secret and expose it as `GITHUB_PACKAGES_TOKEN` before installing.

## Quick start

Import the stylesheet once, wrap your app in `Theme` and compose components:

```tsx
import "@hir-sh/baui/styles.css";

import { Button, Cluster, Field, Heading, Input, Panel, PanelHeader, Stack, Switch, Theme } from "@hir-sh/baui";

export const StoreSettings = () => (
	<Theme lang="en" dir="ltr" mode="light">
		<Panel aria-labelledby="settings-title">
			<PanelHeader>
				<Heading id="settings-title">Store settings</Heading>
			</PanelHeader>
			<form>
				<Stack>
					<Field label="Store name" help="Shown on invoices and receipts.">
						{(control) => <Input {...control} name="store" defaultValue="Forma" />}
					</Field>
					<Switch label="Email me about new orders" name="alerts" defaultChecked />
					<Cluster justify="end">
						<Button type="reset" variant="secondary">
							Reset
						</Button>
						<Button type="submit">Save</Button>
					</Cluster>
				</Stack>
			</form>
		</Panel>
	</Theme>
);
```

`Field` links its label, help and error text to the control you render, so screen readers announce them together. Every component renders a real element and accepts that element's props, including `ref`.

## Theming

`Theme` scopes the palette, typography, language and direction. Set `mode="dark"` for the dark palette. `Theme` stays light until you set it, so follow the system setting or a user choice yourself:

```tsx
import type { ReactNode } from "react";

import { Theme, tokens } from "@hir-sh/baui";

export const App = ({ children, dark, locale }: { children: ReactNode; dark: boolean; locale: string }) => (
	<Theme
		lang={locale}
		dir={locale === "ar" ? "rtl" : "ltr"}
		mode={dark ? "dark" : "light"}
		style={{ "--baui-primary": "#0f766e", "--baui-body-font": '"Inter", system-ui, sans-serif' }}
	>
		<main style={{ minHeight: "100dvh", background: tokens["--baui-canvas"] }}>{children}</main>
	</Theme>
);
```

- **Tokens.** Override any `--baui-*` custom property on `Theme` or in your own CSS. Each theme starts from the default colors, so set colors on `Theme` or `.baui` rather than `:root`. A Navbar, Sidebar, Pagination or Breadcrumb with its own `data-theme` starts over too: give `.baui-navbar`, `.baui-sidebar`, `.baui-pagination` or `.baui-breadcrumb` the same colors. A Toast always starts over, because it is dark in both themes: set its colors on `.baui-toast`. Start with `--baui-primary`, `--baui-secondary`, `--baui-body-font` and `--baui-display-font`. The `style` prop type-checks token names.
- **Your CSS wins.** All BAUI styles live in the `baui` cascade layer, so any unlayered rule in your app overrides them.
- **Token references.** `tokens` maps each token name to its `var()` reference for inline styles, and it resolves in the current theme.
- **Page color.** `Theme` paints the page in `--baui-canvas`, a light gray. Panels, secondary buttons and gray badges are white on it, and in a panel those buttons and badges are gray. If your page is white, set `--baui-raised` to `var(--baui-soft)` on `Theme`.
- **Fonts.** Forma uses [DM Sans](https://fonts.google.com/specimen/DM+Sans). BAUI does not bundle it: load it yourself, for example with `@fontsource-variable/dm-sans`, or set `--baui-body-font`. Without it, text falls back to the system font.
- **Locale.** Pass translated copy, including accessible names, and format dates and amounts with `Intl`. Every component has an Arabic right-to-left story in Storybook.

## Components

<table>
	<tr>
		<td width="50%">
			<picture>
				<source media="(prefers-color-scheme: dark)" srcset="docs/images/inbox-dark.webp" />
				<img alt="Inbox with a list of conversations beside the open one, which shows a photo, a product and suggested answers." src="docs/images/inbox-light.webp" />
			</picture>
		</td>
		<td width="50%">
			<picture>
				<source media="(prefers-color-scheme: dark)" srcset="docs/images/calendar-dark.webp" />
				<img alt="Calendar of a month with deliveries, meetings, sales and stock in a color each." src="docs/images/calendar-light.webp" />
			</picture>
		</td>
	</tr>
	<tr>
		<td width="50%">
			<picture>
				<source media="(prefers-color-scheme: dark)" srcset="docs/images/table-dark.webp" />
				<img alt="Table of the latest orders with product pictures, order numbers, dates, status badges and totals." src="docs/images/table-light.webp" />
			</picture>
		</td>
		<td width="50%">
			<picture>
				<source media="(prefers-color-scheme: dark)" srcset="docs/images/chart-dark.webp" />
				<img alt="Line chart that compares the sales of three months with the time before." src="docs/images/chart-light.webp" />
			</picture>
		</td>
	</tr>
</table>

<!-- components:start -->

106 components. Hover a name for its usage note, or open it for the source and stories.

- **Foundations:** [Heading](src/components/foundations/Heading "The title of the page or of a section."), [Icon](src/components/foundations/Icon "A small line drawing that helps to find a control or a row faster."), [Kbd](src/components/foundations/Kbd "A key to press, such as in a list of shortcuts."), [Text](src/components/foundations/Text "Every text that is not a title."), [Theme](src/components/foundations/Theme "The look, the language and dark mode, once around the whole app."), [VisuallyHidden](src/components/foundations/VisuallyHidden "Words only a screen reader needs, such as the unit of a number.")
- **Layout:** [ActionBar](src/components/layout/ActionBar 'The main things people do on a page, beside its title, such as "Mark as packed" next to a menu.'), [Bento](src/components/layout/Bento "An overview of different things at a glance, such as the start page of an app or the features on a landing page."), [BentoItem](src/components/layout/BentoItem "How many columns and rows a tile of a Bento takes."), [Carousel](src/components/layout/Carousel "A few pictures or cards to browse, where seeing the first ones is enough."), [Cluster](src/components/layout/Cluster "Things in one row that may wrap, such as buttons, badges, or a title with its action."), [Dashboard](src/components/layout/Dashboard "One wide panel beside a narrow one, such as a chart with a list."), [Divider](src/components/layout/Divider "A thin line between topics where space alone does not separate them."), [Grid](src/components/layout/Grid "Cards or fields of the same kind in equal columns, such as team members, prices or two short fields."), [Panel](src/components/layout/Panel "A section of a page whose content belongs together, such as a chart with its title."), [PanelHeader](src/components/layout/PanelHeader "The title of a Panel, with a link or a small control at its end."), [Shell](src/components/layout/Shell "The frame of every page, inside Theme."), [SplitLayout](src/components/layout/SplitLayout "A list beside the item that is open, such as orders, customers or files."), [Stack](src/components/layout/Stack "Things below each other with even space, in a page, a panel or a form."), [Tile](src/components/layout/Tile "One thing to see or to do, with a large picture, such as a product, a next step or a feature.")
- **Actions:** [Button](src/components/actions/Button "Something that happens on this page, such as saving, sending, adding or opening a dialog."), [CopyButton](src/components/actions/CopyButton "A value people need elsewhere, such as a link, a tracking number or a code."), [IconButton](src/components/actions/IconButton "A frequent action whose symbol everyone knows, such as close, search or more."), [Link](src/components/actions/Link "Going somewhere else, such as another page, a section or a file."), [Menu](src/components/actions/Menu "Two or more actions needed now and then, behind one button."), [MenuItem](src/components/actions/MenuItem "One action in a Menu, or with `checked` one option."), [Toolbar](src/components/actions/Toolbar "Tools that work on one thing, such as formatting a text or acting on selected rows.")
- **Forms:** [Checkbox](src/components/forms/Checkbox "Use checked or defaultChecked. Supply a value when several checkboxes share a form name."), [Chip](src/components/forms/Chip "A filter or answer that people toggle. A native checkbox or radio keeps keys and forms working."), [ChipGroup](src/components/forms/ChipGroup "Wrapping Chip children with one name: checkboxes for several picks, radios for one. Put required on the chips."), [Combobox](src/components/forms/Combobox "Field that finds entries of a fixed list by name, such as a customer, a team member or labels. The form submits the
picked values under name. Use Select for a short list, and Suggestions when people may also enter other text."), [Field](src/components/forms/Field "Spread the child function's attributes onto one control to link its label, help and error."), [FileUpload](src/components/forms/FileUpload "Pick or drop files. Name it with Field or aria-label, add children for drop zone text and set limits to check.
Each pick replaces the list, as in the browser. Clear value in onChange or reset the form to empty it."), [FilterBar](src/components/forms/FilterBar "Group related controls in a form. Provide a legend or aria-label. Add filters to show removable chips."), [Input](src/components/forms/Input "Use any native type, including date, search, range and color. Props and ref reach the native input."), [Radio](src/components/forms/Radio "Give related radios the same name and distinct values."), [Rating](src/components/forms/Rating "Asks for a score on a short scale, such as feedback on an order or a reply. Each star is a native
radio, so the form submits the number and arrow keys choose, with or without scripts."), [Segmented](src/components/forms/Segmented "Name the fieldset with aria-label or aria-labelledby. Pass options, or Radio children with a shared name."), [Select](src/components/forms/Select "Pass native options or data. Period and filter triggers reserve room for an icon and a stable label width."), [Suggestions](src/components/forms/Suggestions "Text field with suggestions, such as a search or a city. It accepts other text too. Use Combobox when people must
pick a listed entry, and Select when the list is short."), [Switch](src/components/forms/Switch "Use a stable label for a setting that takes effect immediately."), [Textarea](src/components/forms/Textarea "Set rows for a fixed initial height or omit it to grow with the content.")
- **Navigation:** [Breadcrumb](src/components/navigation/Breadcrumb "The way back up from a page three or more levels deep, such as Products, Lamps, Halm floor lamp."), [BreadcrumbItem](src/components/navigation/BreadcrumbItem "One level in a Breadcrumb."), [CommandPalette](src/components/navigation/CommandPalette "Search and quick commands for the whole app, opened from the navigation or with a shortcut."), [Navbar](src/components/navigation/Navbar "The navigation of a website, a landing page or an app with up to five places."), [NavbarLink](src/components/navigation/NavbarLink "One place in a Navbar."), [Pagination](src/components/navigation/Pagination "Moving through a long list page by page."), [PaginationLink](src/components/navigation/PaginationLink "One page in a Pagination you build yourself."), [Sidebar](src/components/navigation/Sidebar "The navigation of an app people work in, with five places or more."), [SidebarGroup](src/components/navigation/SidebarGroup "Pages that belong to one topic, in an app with more than about eight places."), [SidebarLink](src/components/navigation/SidebarLink "One place in a Sidebar."), [SkipLink](src/components/navigation/SkipLink "The first thing on a page with a navigation, for people who use the keyboard."), [Step](src/components/navigation/Step "One step in a Stepper."), [Stepper](src/components/navigation/Stepper "Where people are in a task of three to six steps, such as a checkout."), [Tabs](src/components/navigation/Tabs "Parts of one record of which people need one at a time, such as Items, Shipping and History."), [Tree](src/components/navigation/Tree "A hierarchy to choose from, such as folders or categories.")
- **Data display:** [Badge](src/components/data/Badge "Short written status, category or count. Tone and icon repeat what the text says."), [Calendar](src/components/data/Calendar "Month grid in any locale. Pick dates with onSelectDate, or render your own links or buttons with renderDay."), [DataTable](src/components/data/DataTable (Supply a caption or accessible name. For compact records, mark cells with data-cell="id", "primary", "secondary", "date", "status" or "amount". Mark the date header too. Compact previews hide static dates on narrow screens. With compact="controls", a date with a sort button or an action stays visible. Mark the column of row checkboxes with data-cell="select", with visually hidden labels, and the column of row buttons or menus with data-cell="actions", in the header too. Any other column can be a data-cell="field" with its name in data-label, which gives it a line of its own in the record. Set data-align="end" on the header and the cells of a column of numbers. Put totals in a tfoot with the same markers. Use SortHeader for sortable columns. Set aria-busy while rows update, with a status message. A checked checkbox in a row's first cell marks the row as selected.)), [DescriptionList](src/components/data/DescriptionList "Show read-only facts about one record, such as an order summary. Wrap one dt and its dd
elements in each div. Keep terms short and put values in the details."), [List](src/components/data/List "Rows of ListItem. Add a heading for a named section and a footer for more."), [ListItem](src/components/data/ListItem "One row of a List: media, a title with details, trailing content and actions. The whole row is a link, a button or static."), [Meter](src/components/data/Meter "Show a level such as storage usage. Set low, high and optimum, or a limit, to color poor levels. Use Progress for ongoing work."), [Metric](src/components/data/Metric "Pass formatted values, a decorative image URL and a trend label including direction and period."), [MetricGrid](src/components/data/MetricGrid "Pass Metric children and a localized comparison label. Label the scrollable group with aria-label."), [Product](src/components/data/Product "Supply a decorative image URL, product name, supporting detail and formatted price."), [ProductList](src/components/data/ProductList "Pair the phone preview with a link to an expanded list for access without swiping. Use bleed inside a page gutter."), [SortHeader](src/components/data/SortHeader "Place in a DataTable header row. Use a visible column name. Keep sorting in the data source."), [Tag](src/components/data/Tag "A value someone chose and can take back, such as an active filter or a selected recipient.
Put several tags in a labelled list or group so people know what they belong to."), [Timeline](src/components/data/Timeline "Events in time order, such as an order's history or an audit log. Add TimelineItem children.
Name it with aria-label or a heading. For newest first, add reversed so the order stays correct."), [TimelineItem](src/components/data/TimelineItem "One event. Lead with what happened, then add details such as who did it.")
- **Charts:** [Breakdown](src/components/charts/Breakdown "Shows how a total splits up, or ranks its parts. The list names every part with its amount, and its share of the total."), [Chart](src/components/charts/Chart "Plot evenly spaced samples. Use unique row labels. Set aria-busy while data loads."), [ChartLegend](src/components/charts/ChartLegend "Names the series of a Chart in a panel header. Give it the names and tones the Chart gets."), [Heatmap](src/components/charts/Heatmap "Shows when most happens, such as orders by weekday and hour, in steps of one color."), [Sparkline](src/components/charts/Sparkline "A trend the size of a word, for a table cell, a list or a Metric. Print the current value beside it.")
- **Feedback and overlays:** [Alert](src/components/feedback/Alert "A message that has to stay in view: a problem people must fix, or news such as a trial that ends soon."), [Dialog](src/components/feedback/Dialog "A short task or a question that must be answered before going on, such as a refund or a deletion."), [Disclosure](src/components/feedback/Disclosure "Details that only some people need, such as answers to common questions or advanced settings."), [Drawer](src/components/feedback/Drawer "More about something on the page, or a longer form, without leaving the page, such as filters or a new product."), [EmptyState](src/components/feedback/EmptyState "The place of a list or a panel that has nothing to show yet, or no results."), [Popover](src/components/feedback/Popover "A small extra that opens next to its button and can be ignored, such as notifications or a filter."), [Progress](src/components/feedback/Progress "Work that goes on, such as an upload, with how much is done."), [ProgressCircle](src/components/feedback/ProgressCircle "How much of a goal is done, where there is little room, such as in a row or a tile."), [Skeleton](src/components/feedback/Skeleton "The place of content that will be there in a moment."), [Spinner](src/components/feedback/Spinner "A short wait of unknown length."), [Status](src/components/feedback/Status 'A short update in its place, such as "Saved" beside a form or the number of results.'), [Toast](src/components/feedback/Toast 'The result of something people just did, such as "Order packed", with Undo.'), [Tooltip](src/components/feedback/Tooltip "A few words about a control, such as what a symbol means.")
- **Messaging:** [Chat](src/components/messaging/Chat "Compose a heading, ChatLog and ChatComposer inside a named conversation."), [ChatComposer](src/components/messaging/ChatComposer "Reply box under a ChatLog. Pass a form action, a named field and submit or attach buttons as children.
They share one frame with the field and end its last line. Where they don't fit beside the text, they take a row below.
It takes the width of its container, not of the draft."), [ChatHeader](src/components/messaging/ChatHeader "Top of a Chat: who the conversation is with. Pass a Badge with the channel or a few actions as children."), [ChatLog](src/components/messaging/ChatLog "Name the keyboard-scrollable log and append messages in chronological order.
Headings between messages mark dates. Set aria-busy while earlier messages load.
Messages of one person in a row stand close together and show the name, portrait and a repeated time or status once.
It takes the width of its container, not of its messages. Its edges fade into the space above and below,
so keep the gap that Chat gives it and put extra padding on the container."), [ChatMessage](src/components/messaging/ChatMessage "One message in a ChatLog. Set aria-busy while its text streams in.
The log moves messages of one person in a row together. Screen readers still hear the name and time of each one."), [Inbox](src/components/messaging/Inbox "List InboxThread links in reading order. Name the list with aria-labelledby and set aria-busy while threads load.
Up and Down, Home and End move focus between the threads, and Tab still reaches each one.
It takes the width of its container, not of its threads."), [InboxLayout](src/components/messaging/InboxLayout "An Inbox, the open Chat as children and details about the person, side by side where they fit.
A phone shows one of them at a time, a tablet the list with the conversation or the details. Give each part an id,
link the threads to the conversation and lead back with an InboxStepLink. This works without scripts and with
the browser's back button."), [InboxStepLink](src/components/messaging/InboxStepLink "Link between the parts of an InboxLayout. It shows only while the part it opens is out of view.
Write where it leads as children, or name an icon alone with aria-label."), [InboxThread](src/components/messaging/InboxThread "One conversation in an Inbox. Use children for the preview and aria-current for the open one.")
- **Media:** [Audio](src/components/media/Audio "A recording to listen to, such as a voice message or a podcast episode."), [Avatar](src/components/media/Avatar "A person or a team, in a list, a conversation or beside a name."), [IconTile](src/components/media/IconTile "A symbol that leads a feature, a category or a row without a picture."), [Video](src/components/media/Video "A film to watch on the page, such as a tour of the product.")
- **Calendar:** [EventCalendar](src/components/calendar/EventCalendar "Calendar of typed events with a category filter, a month grid with day lists, a day timeline and keyboard navigation."), [WeekStrip](src/components/calendar/WeekStrip "One week of selectable days with event dots. Name it with aria-label or aria-labelledby.")
- **Grid:** [DataGrid](src/components/grid/DataGrid "Sort and page many similar records. Describe each column once. Pass filtered rows, for example from a FilterBar.")

<!-- components:end -->

## For AI agents

BAUI ships a catalog generated from its type declarations, with every export, its usage note and its props. Coding agents query it through the `baui-catalog` CLI or its read-only MCP tool instead of guessing props:

```sh
npx --no-install baui-catalog Chart
```

[Agents](docs/agents.md) explains the catalog, the MCP setup and the agent kit.

## Storybook

Storybook shows every component in an interactive Playground with editable props. There is no hosted Storybook yet. To browse it, clone this repository, install as described in [CONTRIBUTING.md](CONTRIBUTING.md#setup), then run:

```sh
pnpm run storybook
```

Open the [Forma dashboard](http://127.0.0.1:6006/?path=/story/layout-shell--forma), pick a component and edit its **Controls**. The toolbar switches theme, direction and viewport.

## Contributing

AI agents build, review and release BAUI. Every change passes strict gates before it merges, including full coverage, mutation testing, browser and accessibility checks and an independent review. Each merge to `main` publishes a new version and a [release](https://github.com/hir-sh/baui/releases) with notes.

### Setup

[CONTRIBUTING.md](CONTRIBUTING.md) explains local setup, the quality gates, how to read a failure and the release rules. The [docs](docs) folder covers each check in depth.

## License

BAUI is available under the [MIT License](LICENSE).
