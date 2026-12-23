import {
	type ComponentPropsWithRef,
	type KeyboardEvent,
	type MouseEvent,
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

import { travel } from "./keys";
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
	/** Runs as the search text changes, and with "" on close, for example to load results from a server. */
	onQueryChange?: (query: string) => void;
};

type Picker = (item: Found) => (event: MouseEvent<HTMLElement>) => void;

const cross = () => (
	<Icon>
		<path d="m6 6 12 12M18 6 6 18" />
	</Icon>
);

const content = (item: Found) => (
	<>
		{item.icon}
		<span className="baui-command-label">{item.label}</span>
		{item.hint === undefined ? null : <span className="baui-command-hint">{item.hint}</span>}
	</>
);

const result = (item: Found, pick: Picker) =>
	item.href === undefined ? (
		<button className="baui-command" type="button" onClick={pick(item)}>
			{content(item)}
		</button>
	) : (
		<a className="baui-command" href={item.href} onClick={pick(item)}>
			{content(item)}
		</a>
	);

const results = (shown: ReturnType<typeof search>, listId: string, pick: Picker, listRef: Ref<HTMLDivElement>) => (
	<div ref={listRef} className="baui-command-results">
		{shown.map((group) => (
			<div key={group.key}>
				<h2 className="baui-command-group" id={`${listId}-${group.key}`}>
					{group.label}
				</h2>
				<ul aria-labelledby={`${listId}-${group.key}`}>
					{group.items.map((item) => (
						<li key={item.key}>{result(item, pick)}</li>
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
 * Search pages and actions from anywhere, in a modal with grouped results. Arrow keys move between
 * the search field and the results, and Enter in the field opens the first result. Searching needs
 * scripts; without them every result is a link to Tab to, and actions do nothing.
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
	const listId = useId();
	const listRef = useRef<HTMLDivElement>(null);
	const shown = search(groups, query, filter);
	useEffect(() => (shortcut === undefined ? undefined : listen(props.id, shortcut)), [props.id, shortcut]);
	const update = (value: string) => {
		setQuery(value);
		onQueryChange?.(value);
		listRef.current?.scrollTo({ top: 0 });
	};
	const pick: Picker = (item) => (event) => {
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
				<IconButton aria-label={closeLabel} command="close" commandfor={props.id} variant="quiet">
					{cross()}
				</IconButton>
			</div>
			{results(shown, listId, pick, listRef)}
			<output className="baui-command-empty">{shown.length === 0 ? empty : null}</output>
		</Dialog>
	);
};

export default CommandPalette;
