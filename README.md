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

- **Foundations:** [Heading](src/components/foundations/Heading "Use level 1 for the page title. Panel headings default to level 2."), [Icon](src/components/foundations/Icon "Decorative line art. Pass SVG children and put the accessible name on the enclosing control."), [Kbd](src/components/foundations/Kbd "A key people press, such as Esc. For a combination, nest one Kbd per key inside an outer Kbd,
as HTML does: Ctrl + K. Write the key names in the reader's language and platform."), [Text](src/components/foundations/Text 'Style inline copy; lines makes it a block. Use tabular for aligned numbers and tone="muted" for supporting text.'), [Theme](src/components/foundations/Theme "Scope typography and the color scheme. Set lang and dir on this boundary or on html."), [VisuallyHidden](src/components/foundations/VisuallyHidden "Supplemental text for assistive technology. Keep interactive content outside.")
- **Layout:** [ActionBar](src/components/layout/ActionBar (What people do on a page, such as "Mark as packed" beside a menu. The buttons stand in a line at the end of the
page's title. On phones they hold on to the bottom of the screen, where the thumb is, and take the place of a
Navbar's dock. Put it into the Shell, once per page, and give it one primary Button. A bar on a page that does not
show needs the hidden attribute, on itself or on the page, or it still takes the dock's place.)), [Bento](src/components/layout/Bento "Tiles of different sizes on twelve columns, for an overview. Put each tile in a BentoItem. Tiles keep the order you write,
so let the columns of each row add up to 12, and put a tall tile before the low ones that stand beside it."), [BentoItem](src/components/layout/BentoItem "The place of one tile in a Bento. The Panel, Tile, Metric or other content inside fills it."), [Carousel](src/components/layout/Carousel "A row of slides that scrolls and snaps, with the next slide peeking in. Pass one li per slide.
People swipe, scroll, or focus the row and use the arrow keys. The buttons and the position need
scripts and hide while every slide fits."), [Cluster](src/components/layout/Cluster "Group actions in a row that wraps when space runs out."), [Dashboard](src/components/layout/Dashboard "Pair a wide primary panel with a supporting panel. MetricGrid spans both columns."), [Divider](src/components/layout/Divider 'Separate topics inside a Panel or Stack. Set aria-orientation="vertical" between items in a row.'), [Grid](src/components/layout/Grid "Tiles and cards in equal columns. Leave columns unset to fit as many as the width allows."), [Panel](src/components/layout/Panel "Label the section with aria-labelledby. Content first, then any dismiss control."), [PanelHeader](src/components/layout/PanelHeader "Place a Heading first, then any actions. The subtitle and the link follow the children."), [Shell](src/components/layout/Shell "Center the header and page inside the same gutters. A Sidebar or sidebar Navbar first stands beside the header and the page."), [SplitLayout](src/components/layout/SplitLayout "A list beside the item that is open, such as orders or customers. Pass the item as children. The list stays in
view and scrolls on its own. Phones and tablets show one of the two at a time. Next to a Sidebar, collapse the
sidebar to its icons, so the page keeps its room."), [Stack](src/components/layout/Stack 'Space items vertically, or side by side with rowAt. Use gap="xs" to pair a label and a hint.'), [Tile](src/components/layout/Tile "A card with one thing to see or do: a title, a line and a large picture. The whole tile can be a link or a toggle button.")
- **Actions:** [Button](src/components/actions/Button 'Native action. Set type="submit" explicitly for form submission.'), [CopyButton](src/components/actions/CopyButton "Copies a value, such as an API key or a link, with one press. Show the value beside it so people
can also select it by hand. Copying needs scripts, so the button stays hidden until they run."), [IconButton](src/components/actions/IconButton "Square target for a single icon. Supply a translated name for the action with aria-label or aria-labelledby."), [Link](src/components/actions/Link "Navigation or download. Pass a button variant for a prominent destination."), [Menu](src/components/actions/Menu 'Offer a short list of actions or options behind one button, such as row actions.
Give the trigger popoverTarget set to this id and aria-haspopup="menu", then render the menu
right after it.'), [MenuItem](src/components/actions/MenuItem "Use a verb for actions. Put an optional decorative Icon before the label."), [Toolbar](src/components/actions/Toolbar "Groups related controls, such as formatting or bulk actions, into one tab stop. Arrow keys move
between the controls and Home and End reach the ends. Text fields inside keep their arrow keys.")
- **Forms:** [Checkbox](src/components/forms/Checkbox "Use checked or defaultChecked. Supply a value when several checkboxes share a form name."), [Chip](src/components/forms/Chip "A filter or answer that people toggle. A native checkbox or radio keeps keys and forms working."), [ChipGroup](src/components/forms/ChipGroup "Wrapping Chip children with one name: checkboxes for several picks, radios for one. Put required on the chips."), [Combobox](src/components/forms/Combobox "Field that finds entries of a fixed list by name, such as a customer, a team member or labels. The form submits the
picked values under name. Use Select for a short list, and Suggestions when people may also enter other text."), [Field](src/components/forms/Field "Spread the child function's attributes onto one control to link its label, help and error."), [FileUpload](src/components/forms/FileUpload "Pick or drop files. Name it with Field or aria-label, add children for drop zone text and set limits to check.
Each pick replaces the list, as in the browser. Clear value in onChange or reset the form to empty it."), [FilterBar](src/components/forms/FilterBar "Group related controls in a form. Provide a legend or aria-label. Add filters to show removable chips."), [Input](src/components/forms/Input "Use any native type, including date, search, range and color. Props and ref reach the native input."), [Radio](src/components/forms/Radio "Give related radios the same name and distinct values."), [Rating](src/components/forms/Rating "Asks for a score on a short scale, such as feedback on an order or a reply. Each star is a native
radio, so the form submits the number and arrow keys choose, with or without scripts."), [Segmented](src/components/forms/Segmented "Name the fieldset with aria-label or aria-labelledby. Pass options, or Radio children with a shared name."), [Select](src/components/forms/Select "Pass native options or data. Period and filter triggers reserve room for an icon and a stable label width."), [Suggestions](src/components/forms/Suggestions "Text field with suggestions, such as a search or a city. It accepts other text too. Use Combobox when people must
pick a listed entry, and Select when the list is short."), [Switch](src/components/forms/Switch "Use a stable label for a setting that takes effect immediately."), [Textarea](src/components/forms/Textarea "Set rows for a fixed initial height or omit it to grow with the content.")
- **Navigation:** [Breadcrumb](src/components/navigation/Breadcrumb "Give the trail a name and place BreadcrumbItem children in root-to-page order."), [BreadcrumbItem](src/components/navigation/BreadcrumbItem "Use a link for ancestors and plain text with active for the current page."), [CommandPalette](src/components/navigation/CommandPalette "Search pages and actions from anywhere, in a modal with grouped results. Arrow keys move between
the search field and the results. Enter in the field opens the marked result: the one under the pointer,
else the first. Searching needs scripts; without them every result is a link to Tab to, and actions do nothing."), [Navbar](src/components/navigation/Navbar "Label this landmark. Docked positions need 5.25rem plus the bottom safe gap in page and scroll padding."), [NavbarLink](src/components/navigation/NavbarLink "Supply a short label as children and an optional decorative icon. Mark one destination active."), [Pagination](src/components/navigation/Pagination "Name the result set. Pass page, count and labels to list the pages, hasNext in place of an unknown count, or add your own PaginationLink children."), [PaginationLink](src/components/navigation/PaginationLink "Use a page URL. Set active on the current page and rel on the previous and next links."), [Sidebar](src/components/navigation/Sidebar 'Side navigation for an app with many sections. Put SidebarLink and SidebarGroup children in reading order and
label the landmark. Give top-level items an icon for the rail. On phones a menu button opens it as a drawer,
and in a Shell it shares the first row with a header right after it. Without scripts the labels show, except
with "auto" on tablets while every group is closed. Groups and the drawer still open.'), [SidebarGroup](src/components/navigation/SidebarGroup "A section of a Sidebar with SidebarLink children or further groups. Set open on the group that holds the current
page. Opening and closing work without scripts. In the icon rail a press shows the labels and opens the group."), [SidebarLink](src/components/navigation/SidebarLink "One destination in a Sidebar or SidebarGroup. Supply a short label as children and mark the current page active."), [SkipLink](src/components/navigation/SkipLink "Place first in the tab order. Point href to the main content with tabIndex={-1}."), [Step](src/components/navigation/Step "One stage of a Stepper. Set active on the current step, which can also have a problem."), [Stepper](src/components/navigation/Stepper "List Step children in order. Set start for a flow that continues on another page."), [Tabs](src/components/navigation/Tabs "Switch between related views of one record, such as items, shipping and history.
Use Segmented to choose a value and Navbar to move between pages. Switching needs scripts;
server markup shows the selected panel."), [Tree](src/components/navigation/Tree "Shows a hierarchy to pick from, such as product categories, folders or teams. Arrow keys move,
open and close items, and typing a letter jumps to the next item that starts with it. A press
on a branch opens or closes it and selects it. Use Navbar for page navigation. Opening, closing
and selecting need scripts; server markup shows the items open at first.")
- **Data display:** [Badge](src/components/data/Badge "Short written status, category or count. Tone and icon repeat what the text says."), [Calendar](src/components/data/Calendar "Month grid in any locale. Pick dates with onSelectDate, or render your own links or buttons with renderDay."), [DataTable](src/components/data/DataTable (Supply a caption or accessible name. For compact records, mark cells with data-cell="id", "primary", "secondary", "date", "status" or "amount". Mark the date header too. Compact previews hide static dates on narrow screens. With compact="controls", a date with a sort button or an action stays visible. Mark the column of row checkboxes with data-cell="select", with visually hidden labels, and the column of row buttons or menus with data-cell="actions", in the header too. Any other column can be a data-cell="field" with its name in data-label, which gives it a line of its own in the record. Set data-align="end" on the header and the cells of a column of numbers. Put totals in a tfoot with the same markers. Use SortHeader for sortable columns. Set aria-busy while rows update, with a status message. A checked checkbox in a row's first cell marks the row as selected.)), [DescriptionList](src/components/data/DescriptionList "Show read-only facts about one record, such as an order summary. Wrap one dt and its dd
elements in each div. Keep terms short and put values in the details."), [List](src/components/data/List "Rows of ListItem. Add a heading for a named section and a footer for more."), [ListItem](src/components/data/ListItem "One row of a List: media, a title with details, trailing content and actions. The whole row is a link, a button or static."), [Meter](src/components/data/Meter "Show a level such as storage usage. Set low, high and optimum, or a limit, to color poor levels. Use Progress for ongoing work."), [Metric](src/components/data/Metric "Pass formatted values, a decorative image URL and a trend label including direction and period."), [MetricGrid](src/components/data/MetricGrid "Pass Metric children and a localized comparison label. Label the scrollable group with aria-label."), [Product](src/components/data/Product "Supply a decorative image URL, product name, supporting detail and formatted price."), [ProductList](src/components/data/ProductList "Pair the phone preview with a link to an expanded list for access without swiping. Use bleed inside a page gutter."), [SortHeader](src/components/data/SortHeader "Place in a DataTable header row. Use a visible column name. Keep sorting in the data source."), [Tag](src/components/data/Tag "A value someone chose and can take back, such as an active filter or a selected recipient.
Put several tags in a labelled list or group so people know what they belong to."), [Timeline](src/components/data/Timeline "Events in time order, such as an order's history or an audit log. Add TimelineItem children.
Name it with aria-label or a heading. For newest first, add reversed so the order stays correct."), [TimelineItem](src/components/data/TimelineItem "One event. Lead with what happened, then add details such as who did it.")
- **Charts:** [Breakdown](src/components/charts/Breakdown "Shows how a total splits up, or ranks its parts. The list names every part with its amount, and its share of the total."), [Chart](src/components/charts/Chart "Plot evenly spaced samples. Use unique row labels. Set aria-busy while data loads."), [ChartLegend](src/components/charts/ChartLegend "Names the series of a Chart in a panel header. Give it the names and tones the Chart gets."), [Heatmap](src/components/charts/Heatmap "Shows when most happens, such as orders by weekday and hour, in steps of one color."), [Sparkline](src/components/charts/Sparkline "A trend the size of a word, for a table cell, a list or a Metric. Print the current value beside it.")
- **Feedback and overlays:** [Alert](src/components/feedback/Alert "Keep error and warning for urgent problems and include a correction. Use info or success for a banner that can wait,
such as a trial that ends soon."), [Dialog](src/components/feedback/Dialog "Give it a heading, a description, a closeLabel and a footer that stay in view while the body scrolls. Or name it
with aria-labelledby and include a close action. Open it with a show-modal command Button, or with modal and open
or defaultOpen. On a phone it comes up from the bottom."), [Disclosure](src/components/feedback/Disclosure "Give related disclosures the same unique name for a native single-open accordion."), [Drawer](src/components/feedback/Drawer "Side panel or bottom sheet with the Dialog API. Give it a heading and closeLabel for a header that stays
in view while the body scrolls, or name it with aria-labelledby and include your own close action."), [EmptyState](src/components/feedback/EmptyState "Compose a heading, a short explanation and a next action inside the empty region."), [Popover](src/components/feedback/Popover "Match id to the button's popoverTarget. Auto mode supports Escape and outside clicks, and closes after a followed link."), [Progress](src/components/feedback/Progress "Show the share of work done. Omit value while the amount is unknown to show an indeterminate bar."), [ProgressCircle](src/components/feedback/ProgressCircle "Shows how much of a known amount is done, as a compact ring for cards, rows and checklists.
Use Progress for a full-width bar and Spinner when the amount is unknown."), [Skeleton](src/components/feedback/Skeleton "Decorative placeholder. Announce loading once on the containing region."), [Spinner](src/components/feedback/Spinner 'Shows that work of unknown length is running. Use Progress when the amount done is known.
Set aria-busy on the region that is loading, since screen readers may not announce a new
spinner. In a button, keep visible text such as "Saving" beside it.'), [Status](src/components/feedback/Status "Mount an empty output first, then update children for polite announcements. Use Alert for a heading, actions or a dismiss button."), [Toast](src/components/feedback/Toast "Mount one Toast per app and pass it a store from createToasts, so any code can show a message. Without a store,
replace children to announce the next message. While a modal dialog is open, the message moves into it and covers
it, so its buttons keep working. It is dark in both themes."), [Tooltip](src/components/feedback/Tooltip "Use a short label or named icon as children. Put optional help in tip.")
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
- **Media:** [Audio](src/components/media/Audio "Audio player with a required captions track. Pass labels for Forma controls, which replace the
browser's once scripts run. Pass more languages as track children. Add a visible transcript
beside it, since browsers do not show captions for audio."), [Avatar](src/components/media/Avatar "Portrait, or initials on a tinted circle. The ref, image attributes and events reach the image only while it shows."), [IconTile](src/components/media/IconTile "Tinted square around one line icon. Leads a list row or a card."), [Video](src/components/media/Video "Video that plays inline, with a required captions track. Pass labels for Forma controls below
the picture, which replace the browser's once scripts run. Pass more languages, sources and
descriptions as children. The captions toggle shows the track marked default.")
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
