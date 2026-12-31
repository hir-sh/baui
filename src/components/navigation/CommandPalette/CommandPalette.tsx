import {
	type ComponentProps,
	type ComponentPropsWithRef,
	type KeyboardEvent,
	type MouseEvent,
	type PointerEvent,
	type ReactNode,
	type Ref,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";

import IconButton from "@/components/actions/IconButton";
import Dialog from "@/components/feedback/Dialog";
import Input from "@/components/forms/Input";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { direct } from "@/shared/events";
import { cross } from "@/shared/glyphs";

import { points, travel } from "./keys";
import { type CommandGroup, type Found, search } from "./search";
import { listen } from "./shortcut";

type CommandPaletteProps = Omit<ComponentPropsWithRef<"dialog">, "children" | "onSelect"> & {
	/** Open it from a Button with command="show-modal" and commandfor set to this id. */
	id: string;
	/** Names the dialog and the search field, such as "Search". */
	"aria-label": string;
	/** Names the close button, such as "Close". Touch screens have no Escape key. */
	closeLabel: string;
	/** Results in the order people should meet them. Groups without a match are hidden. */
	groups: readonly CommandGroup[];
	/** Shown and announced when nothing matches, such as "No results". */
	empty: ReactNode;
	/** Hint in the empty search field, such as "Search orders and pages". */
	placeholder?: string;
	/** Set false when onQueryChange loads results that already match, such as from a server search. */
	filter?: boolean;
	/** A letter that opens the palette with Ctrl or ⌘. Show it on the trigger with Kbd. Use one palette per letter. */
	shortcut?: string;
	/** Runs when someone picks a result, after the palette closes. Call preventDefault to handle a link yourself. */
	onSelect?: (id: string, event: MouseEvent<HTMLElement>) => void;
	/** Runs when the palette opens or closes, for example to give the open search a step of its own in the browser history. */
	onOpenChange?: ComponentProps<typeof Dialog>["onOpenChange"];
	/** Runs as the search text changes, and with "" on close, for example to load results from a server. */
	onQueryChange?: (query: string) => void;
};

interface Marks {
	pick: (item: Found) => (event: MouseEvent<HTMLElement>) => void;
	/** Key of the result under the pointer, until the keyboard takes over. */
	pointed: string | undefined;
	point: (key: string | undefined) => void;
}

const closeButton = (label: string, palette: string) => (
	<IconButton aria-label={label} command="close" commandfor={palette} variant="quiet">
		<Icon>
			<path d={cross} />
		</Icon>
	</IconButton>
);

const content = (item: Found) => (
	<>
		{item.icon}
		<span className="baui-command-label">{item.label}</span>
		{item.hint === undefined ? null : <span className="baui-command-hint">{item.hint}</span>}
	</>
);

const result = (item: Found, { pick, point, pointed }: Marks) => {
	const props = {
		className: "baui-command",
		"data-pointed": item.key === pointed ? true : undefined,
		onClick: pick(item),
		onPointerMove: (event: PointerEvent<HTMLElement>) => {
			if (points(event)) {
				point(item.key);
			}
		},
	};
	return item.href === undefined ? (
		<button type="button" {...props}>
			{content(item)}
		</button>
	) : (
		<a href={item.href} {...props}>
			{content(item)}
		</a>
	);
};

const results = (shown: ReturnType<typeof search>, listId: string, marks: Marks, listRef: Ref<HTMLDivElement>) => (
	<div
		ref={listRef}
		className="baui-command-results"
		onFocus={() => {
			marks.point(undefined);
		}}
		onPointerLeave={() => {
			marks.point(undefined);
		}}
	>
		{shown.map((group) => (
			<div key={group.key}>
				<h2 className="baui-command-group" id={`${listId}-${group.key}`}>
					{group.label}
				</h2>
				<ul aria-labelledby={`${listId}-${group.key}`}>
					{group.items.map((item) => (
						<li key={item.key}>{result(item, marks)}</li>
					))}
				</ul>
			</div>
		))}
	</div>
);

// The app's onKeyDown runs first and can take a key with preventDefault, as in Toolbar.
const keys = (onKeyDown: CommandPaletteProps["onKeyDown"]) => (event: KeyboardEvent<HTMLDialogElement>) => {
	onKeyDown?.(event);
	if (!event.defaultPrevented) {
		travel(event);
	}
};

// The next search starts empty once the palette closes, but not when a dialog inside it does.
const clear = (update: (value: string) => void) =>
	direct(() => {
		update("");
	});

/**
 * Search pages and actions from anywhere, in a modal with grouped results. Arrow keys move between the search field
 * and the results. Enter in the field opens the marked result: the one under the pointer, else the first. Searching
 * needs scripts; without them every result is a link to Tab to, and actions do nothing.
 *
 * @use Search and quick commands for the whole app, opened from the navigation or with a shortcut.
 * @instead Suggestions to search one list on a page.
 * @instead Menu for a few actions on one thing.
 * @avoid Making it the only way to a page. Many people never find it.
 */
const CommandPalette = ({
	className,
	closeLabel,
	empty,
	filter = true,
	groups,
	onClose,
	onKeyDown,
	onQueryChange,
	onSelect,
	placeholder,
	shortcut,
	...props
}: CommandPaletteProps) => {
	const [query, setQuery] = useState("");
	const [pointed, setPointed] = useState<string>();
	const listId = useId();
	const listRef = useRef<HTMLDivElement>(null);
	const shown = search(groups, query, filter);
	useEffect(() => (shortcut === undefined ? undefined : listen(props.id, shortcut)), [props.id, shortcut]);
	const update = (value: string) => {
		setQuery(value);
		setPointed(undefined);
		onQueryChange?.(value);
		listRef.current?.scrollTo({ top: 0 });
	};
	const pick: Marks["pick"] = (item) => (event) => {
		event.currentTarget.closest("dialog")?.close();
		onSelect?.(item.id, event);
	};
	return (
		<Dialog
			closedby="any"
			{...props}
			className={classes("baui-command-palette", className)}
			onClose={(event) => {
				clear(update)(event);
				onClose?.(event);
			}}
			onKeyDown={keys(onKeyDown)}
		>
			<div className="baui-command-search">
				<Input
					aria-label={props["aria-label"]}
					autoComplete="off"
					enterKeyHint="go"
					placeholder={placeholder}
					value={query}
					onChange={(event) => {
						update(event.target.value);
					}}
				/>
				{closeButton(closeLabel, props.id)}
			</div>
			{results(shown, listId, { pick, point: setPointed, pointed }, listRef)}
			<output className="baui-command-empty">{shown.length === 0 ? empty : null}</output>
		</Dialog>
	);
};

export default CommandPalette;
