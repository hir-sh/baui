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

- **One design language.** Every component follows [Forma](docs/design.md): white and tinted tiles on a calm page, generous spacing and one consistent type scale, from phone to wide desktop.
- **Accessible by default.** Native buttons, links, form controls, `<dialog>`, popovers and `<details>` do the work, so keyboard, focus and screen reader support come from the browser. Native actions such as opening a dialog work even without JavaScript.
- **Tested in real browsers.** Every component runs in seven browser profiles across Chromium, Firefox and WebKit, including forced colors, with an axe accessibility scan in every test.
- **React 19 and TypeScript.** Components pass native props and refs through to the element and ship strict types. The package is ESM, renders on the server and has no runtime dependencies besides React. Only the [rich text editor](#rich-text) needs Tiptap, and it comes from an import of its own.
- **Themes through tokens.** Colors, type, spacing and shapes are CSS custom properties in a `baui` cascade layer. Override a token or write plain CSS. Your styles win without specificity battles.
- **Dark mode, RTL and any locale.** Switch the palette with one prop. Layouts use logical properties, and every visible text and accessible name comes from your app.
- **Ready for AI agents.** [One command](#for-ai-agents) gives coding agents a guide to good pages, complete pages to start from, and for every component when to use it, what to avoid and an example.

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

If an AI agent builds your screens, also run `npx --no-install baui-catalog init` once. [For AI agents](#for-ai-agents) says what it does.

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

### Rich text

`RichText` edits articles, product descriptions and emails as HTML. It stands on [Tiptap](https://tiptap.dev), so it comes from an import of its own, and only apps that use it install Tiptap:

```sh
pnpm add @tiptap/core @tiptap/react @tiptap/starter-kit
```

```tsx
import { Icon } from "@hir-sh/baui";
import { RichText, type RichTextLabels, type RichTextTool } from "@hir-sh/baui/editor";

const signature: RichTextTool = {
	id: "signature",
	label: "Signature",
	icon: (
		<Icon>
			<path d="M4 17c4 0 5-11 8-11s-2 11 1 11 3-4 7-4" />
		</Icon>
	),
	onSelect: (editor) => {
		editor.chain().focus().insertContent("<p>Your team at the shop</p>").run();
	},
};

export const ArticleField = ({ labels }: { labels: RichTextLabels }) => (
	<RichText aria-label="Article" labels={labels} name="body" tools={[signature]} />
);
```

`labels` holds every word of the toolbar, and `npx --no-install baui-catalog show RichText` prints an example with all of them. `tools` adds buttons of your app, and `extensions` takes Tiptap extensions for blocks of your own. `onPicture` stores a picture and returns its address. Clean the HTML on your server before you show it to others, because a request can come from anywhere.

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
- **Print.** Every page prints in light colors, also in the dark theme. Navigation, buttons and toasts stay out, a panel moves to the next page before it breaks, and a table shows all its columns and repeats its header. Dark colors that you set yourself print too, so put them into `@media not print`.
- **Fonts.** Forma uses [DM Sans](https://fonts.google.com/specimen/DM+Sans). BAUI does not bundle it: load it yourself, for example with `@fontsource-variable/dm-sans` or `@fontsource/dm-sans`, or set `--baui-body-font`. Without it, text falls back to the system font.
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

133 components. Hover a name for its usage note, or open it for the source and stories.

- **Foundations:** [Code](src/components/foundations/Code "A word people type or look for exactly as it stands, in a line of text or a table cell."), [CodeBlock](src/components/foundations/CodeBlock "A snippet to paste somewhere else, a command, a log or an error report."), [Heading](src/components/foundations/Heading "The title of the page or of a section."), [Icon](src/components/foundations/Icon "A small line drawing that helps to find a control or a row faster."), [Kbd](src/components/foundations/Kbd "A key to press, such as in a list of shortcuts."), [Text](src/components/foundations/Text "Every text that is not a title."), [Theme](src/components/foundations/Theme "The look, the language and dark mode, once around the whole app."), [VisuallyHidden](src/components/foundations/VisuallyHidden "Words only a screen reader needs, such as the unit of a number.")
- **Layout:** [ActionBar](src/components/layout/ActionBar 'The main things people do on a page, beside its title, such as "Mark as packed" next to a menu.'), [AsideLayout](src/components/layout/AsideLayout "Something that belongs to the whole page beside it: the order while people check out, the price of a home, the contents of an article."), [Bento](src/components/layout/Bento "An overview of different things at a glance, such as the start page of an app or the features on a landing page."), [BentoItem](src/components/layout/BentoItem "How many columns and rows a tile of a Bento takes."), [Carousel](src/components/layout/Carousel "A few pictures or cards to browse, where seeing the first ones is enough."), [Cluster](src/components/layout/Cluster "Things in one row that may wrap, such as buttons, badges, or a title with its action."), [Dashboard](src/components/layout/Dashboard "One wide panel beside a narrow one, such as a chart with a list."), [Divider](src/components/layout/Divider "A thin line between topics where space alone does not separate them."), [Grid](src/components/layout/Grid "Cards or fields of the same kind in equal columns, such as team members, prices or two short fields."), [Panel](src/components/layout/Panel "A section of a page whose content belongs together, such as a chart with its title."), [PanelHeader](src/components/layout/PanelHeader "The title of a Panel, with a link or a small control at its end."), [Shell](src/components/layout/Shell "The frame of every page, inside Theme."), [SplitLayout](src/components/layout/SplitLayout "A list beside the item that is open, such as orders, customers or files."), [Stack](src/components/layout/Stack "Things below each other with even space, in a page, a panel or a form."), [Tile](src/components/layout/Tile "One thing to see or to do, with a large picture, such as a product, a next step or a feature.")
- **Actions:** [Button](src/components/actions/Button "Something that happens on this page, such as saving, sending, adding or opening a dialog."), [CopyButton](src/components/actions/CopyButton "A value people need elsewhere, such as a link, a tracking number or a code."), [IconButton](src/components/actions/IconButton "A frequent action whose symbol everyone knows, such as close, search or more."), [IconLink](src/components/actions/IconLink "A place whose symbol everyone knows, such as back to the list, a profile on another site or the cart."), [Link](src/components/actions/Link "Going somewhere else, such as another page, a section or a file."), [Menu](src/components/actions/Menu "Two or more actions needed now and then, behind one button."), [MenuGroup](src/components/actions/MenuGroup "Parts of a longer Menu, or one choice in it, such as what a list is sorted by."), [MenuItem](src/components/actions/MenuItem "One action in a Menu, or with `checked` one option that goes on and off."), [MenuLink](src/components/actions/MenuLink 'A page, a section or a file that a Menu leads to, such as "Settings" in an account menu.'), [Toolbar](src/components/actions/Toolbar "Tools that work on one thing, such as formatting a text or acting on selected rows.")
- **Forms:** [Checkbox](src/components/forms/Checkbox "Any number of choices from a list, or one thing to agree to before sending a form."), [Chip](src/components/forms/Chip "A quick filter or a short answer people tap, such as Seating or Tables above a list of products."), [ChipGroup](src/components/forms/ChipGroup "Several Chips that belong together, such as the filters of a list."), [Combobox](src/components/forms/Combobox "One or several entries from a long list, found by typing, such as a customer."), [Field](src/components/forms/Field "Every input with a label, together with its help and its error."), [FieldGroup](src/components/forms/FieldGroup "A question that takes several controls to answer: a set of Radio, Checkbox or Switch, a Rating, or an address in three fields."), [FileUpload](src/components/forms/FileUpload "Pictures or documents people add, by choosing or by dropping them."), [FilterBar](src/components/forms/FilterBar "Search and filters above a list or a table."), [Input](src/components/forms/Input "A short piece of text or a number, inside a Field."), [Radio](src/components/forms/Radio "One of a few choices that need an explanation, such as delivery options."), [Rating](src/components/forms/Rating "A score people give, such as for an order or an answer."), [Segmented](src/components/forms/Segmented "Two to four short options of which one is on, such as Day, Week and Month."), [Select](src/components/forms/Select "One of a known list of about five to fifteen values, such as a country or a period."), [Suggestions](src/components/forms/Suggestions "A text field that offers entries while people type, such as a search or a city."), [Switch](src/components/forms/Switch "A setting that is on or off and applies at once."), [Textarea](src/components/forms/Textarea "Text of more than one line, such as a note.")
- **Special fields:** [CodeField](src/components/inputs/CodeField "A short code from a message, an email or an authenticator app."), [DatePicker](src/components/inputs/DatePicker "One day that depends on the week or on closed days, such as an appointment or a delivery."), [NumberField](src/components/inputs/NumberField "A small count that people change by a few, such as guests, pieces or licenses."), [PasswordField](src/components/inputs/PasswordField "Signing in, and choosing a new password."), [RangeSlider](src/components/inputs/RangeSlider "A lowest and a highest value to filter by, such as a price or a size."), [Slider](src/components/inputs/Slider "A number people try out, where near enough is good enough, such as a monthly goal, a budget or a volume."), [Swatch](src/components/inputs/Swatch "Choosing a color, a fabric or a wood by looking at it.")
- **Text to read:** [Prose](src/components/reading/Prose "Text people read: a help article, a post, terms or a changelog."), [Quote](src/components/reading/Quote "A voice of a customer on a landing page, or a passage from somewhere else in an article."), [Steps](src/components/reading/Steps "How something is done, in an article or on a landing page: three to eight steps."), [TableOfContents](src/components/reading/TableOfContents "A long article, terms or settings on one page, with four parts or more.")
- **Text to write:** [RichText](src/components/editor/RichText "A text that needs structure, such as an article, a product description or an email.")
- **Navigation:** [Breadcrumb](src/components/navigation/Breadcrumb "The way back up from a page three or more levels deep, such as Products, Lamps, Halm floor lamp."), [BreadcrumbItem](src/components/navigation/BreadcrumbItem "One level in a Breadcrumb."), [CommandPalette](src/components/navigation/CommandPalette "Search and quick commands for the whole app, opened from the navigation or with a shortcut."), [Navbar](src/components/navigation/Navbar "The navigation of a website, a landing page or an app with up to five places."), [NavbarLink](src/components/navigation/NavbarLink "One place in a Navbar."), [Pagination](src/components/navigation/Pagination "Moving through a long list page by page."), [PaginationLink](src/components/navigation/PaginationLink "One page in a Pagination you build yourself."), [Sidebar](src/components/navigation/Sidebar "The navigation of an app people work in, with five places or more."), [SidebarGroup](src/components/navigation/SidebarGroup "Pages that belong to one topic, in an app with more than about eight places."), [SidebarLink](src/components/navigation/SidebarLink "One place in a Sidebar."), [SkipLink](src/components/navigation/SkipLink "The first thing on a page with a navigation, for people who use the keyboard."), [Step](src/components/navigation/Step "One step in a Stepper."), [Stepper](src/components/navigation/Stepper "Where people are in a task of three to six steps, such as a checkout."), [Tabs](src/components/navigation/Tabs "Parts of one record of which people need one at a time, such as Items, Shipping and History."), [Tree](src/components/navigation/Tree "A hierarchy to choose from, such as folders or categories.")
- **Data display:** [Badge](src/components/data/Badge "The state of one thing in a word, such as Paid, or a count beside a title."), [Calendar](src/components/data/Calendar "A date or a range to pick from a month, such as a stay or a delivery day."), [CompareTable](src/components/data/CompareTable "A choice between two to four plans, products or offers with the same facts for each."), [DataTable](src/components/data/DataTable "A few rows with columns to compare, such as the last orders or the lines of an invoice."), [DescriptionList](src/components/data/DescriptionList "The facts about one thing, such as the price, the size and the stock of a product."), [List](src/components/data/List "Similar things to open or go through, such as tasks, people or files."), [ListItem](src/components/data/ListItem "One row of a List."), [Meter](src/components/data/Meter "How full something is or how close to a limit, such as storage or a budget."), [Metric](src/components/data/Metric "One number people check often, with how it changed."), [MetricGrid](src/components/data/MetricGrid "Two to four numbers that matter equally, such as the key figures of a report."), [Product](src/components/data/Product "One article in a ProductList."), [ProductList](src/components/data/ProductList "A short ranking of articles with picture, detail and price."), [SortHeader](src/components/data/SortHeader "The head of a column people can sort, in a DataTable."), [Stars](src/components/data/Stars "The score of a product, a place or a person, with how many people gave it."), [Tag](src/components/data/Tag "A value people chose and can take back, such as a filter or a recipient."), [Timeline](src/components/data/Timeline "What happened, in order, such as the way of a parcel."), [TimelineItem](src/components/data/TimelineItem "One event in a Timeline.")
- **Charts:** [Breakdown](src/components/charts/Breakdown "How a total splits up, such as sales by channel, or a ranking, such as the best products."), [Chart](src/components/charts/Chart "How an amount changes over time, such as sales per day."), [ChartLegend](src/components/charts/ChartLegend "The names of the lines in a panel's header, where the chart has no room of its own for them."), [Heatmap](src/components/charts/Heatmap "When most happens, such as orders by weekday and hour."), [Sparkline](src/components/charts/Sparkline "Which way a number goes, in a Metric, a row or a tile."), [StatusHistory](src/components/charts/StatusHistory "Uptime, or the results of a daily check, such as deliveries on time in 90 days.")
- **Feedback and overlays:** [Alert](src/components/feedback/Alert "A message that has to stay in view: a problem people must fix, or news such as a trial that ends soon."), [Dialog](src/components/feedback/Dialog "A short task or a question that must be answered before going on, such as a refund or a deletion."), [Disclosure](src/components/feedback/Disclosure "Details that only some people need, such as answers to common questions or advanced settings."), [Drawer](src/components/feedback/Drawer "More about something on the page, or a longer form, without leaving the page, such as filters or a new product."), [EmptyState](src/components/feedback/EmptyState "The place of a list or a panel that has nothing to show yet, or no results."), [Popover](src/components/feedback/Popover "A small extra that opens next to its button and can be ignored, such as notifications or a filter."), [Progress](src/components/feedback/Progress "Work that goes on, such as an upload, with how much is done."), [ProgressCircle](src/components/feedback/ProgressCircle "How much of a goal is done, where there is little room, such as in a row or a tile."), [Skeleton](src/components/feedback/Skeleton "The place of content that will be there in a moment."), [Spinner](src/components/feedback/Spinner "A short wait of unknown length."), [Status](src/components/feedback/Status 'A short update in its place, such as "Saved" beside a form.'), [Toast](src/components/feedback/Toast 'The result of something people just did, such as "Order packed", with Undo.'), [Tooltip](src/components/feedback/Tooltip "A term or a number that a few words explain, such as what a total includes.")
- **Messaging:** [Chat](src/components/messaging/Chat "A conversation people take part in, with messages and a field to answer."), [ChatComposer](src/components/messaging/ChatComposer "The field to write and send an answer, at the end of a Chat."), [ChatHeader](src/components/messaging/ChatHeader "Who the conversation is with, at the top of a Chat."), [ChatLog](src/components/messaging/ChatLog "The messages of a Chat."), [ChatMessage](src/components/messaging/ChatMessage "One message in a ChatLog, or with `draft` one that waits to be sent."), [Inbox](src/components/messaging/Inbox "The conversations to choose from, newest first."), [InboxLayout](src/components/messaging/InboxLayout "A page to work through messages: the list, the open conversation and who it is with."), [InboxStepLink](src/components/messaging/InboxStepLink "The way between the list, the conversation and the details on a phone."), [InboxThread](src/components/messaging/InboxThread "One conversation in an Inbox.")
- **Media:** [Audio](src/components/media/Audio "A recording to listen to, such as a voice message or a podcast episode."), [Avatar](src/components/media/Avatar "A person or a team, in a list, a conversation or beside a name."), [AvatarGroup](src/components/media/AvatarGroup "Who takes part, in a row, on a tile or beside a title, such as the team of a project."), [Gallery](src/components/media/Gallery "Pictures of a product, a home or a place."), [IconTile](src/components/media/IconTile "A symbol that leads a feature, a category or a row without a picture."), [Picture](src/components/media/Picture "A photo, a product or a screenshot, alone or in a tile."), [Video](src/components/media/Video "A film to watch on the page, such as a tour of the product.")
- **Board:** [Board](src/components/board/Board "Work that passes through three to six states, such as tasks, orders or applicants, where people move it by hand.")
- **Calendar:** [EventCalendar](src/components/calendar/EventCalendar "Appointments, deliveries and other dates to plan, seen by month, week or day."), [PeriodPicker](src/components/calendar/PeriodPicker "A report about any stretch of time, such as the last 30 days or from one day to another."), [WeekStrip](src/components/calendar/WeekStrip "The days of one week to choose from, above a day's appointments.")
- **Grid:** [DataGrid](src/components/grid/DataGrid "Many records to sort, page and compare, such as all orders.")

<!-- components:end -->

## For AI agents

Run this once in your project after installing BAUI, and commit what it writes:

```sh
npx --no-install baui-catalog init
```

It copies the BAUI skill to `.claude/skills` and `.agents/skills`, where coding agents look for skills, and adds a short block to your `AGENTS.md`, and to `CLAUDE.md` if you have one. From then on an agent finds the guide without being told: which page to start from, which component fits, what to avoid, and how to check the result. Run it again after an update of BAUI.

These commands print short text instead of long declarations. The skill leads agents to all but the last, which [an MCP client starts](docs/agents.md):

| Command                                         | Prints                                                              |
| ----------------------------------------------- | ------------------------------------------------------------------- |
| `npx --no-install baui-catalog index`           | Every component, with one line that says when to use it             |
| `npx --no-install baui-catalog show Dialog`     | When to use it, what else fits, what to avoid, props and an example |
| `npx --no-install baui-catalog recipe overview` | A complete page to start from                                       |
| `npx --no-install baui-catalog check`           | What on your finished pages does not fit the guide, with the line   |
| `npx --no-install baui-catalog --mcp`           | The same as an MCP server                                           |

[Agents](docs/agents.md) explains the skill, the catalog, the MCP setup and how pages made by agents are tested.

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
