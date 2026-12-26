import { has, inside, is, layers, own, repeated, text } from "./tree.js";

const plainWords = (value) => value.replaceAll(/\s+/gu, " ").trim().toLowerCase();

// Whether a text holds these pieces one after the other, with anything between them.
const holds = (whole, [piece, ...others]) => {
	const at = whole.indexOf(piece);
	return at >= 0 && (others.length === 0 || holds(whole.slice(at + piece.length), others));
};

// Whether a name that is written out here leaves out the words between the tags. Code between them may say anything.
const leavesOut = ({ props, words }) => {
	const { code, text: name = "" } = props.get("aria-label") ?? {};
	const written = code ? /^(["'`]).*\1$/su.test(name) : name !== "";
	return written && !holds(plainWords(name), words.map(plainWords));
};

const matches = (source, expression) => [...source.matchAll(expression)].map(({ index }) => ({ start: index }));

// Prose gives plain headings and tables their look, but no control.
const inArticle = (element) => ["h1", "h2", "table"].includes(element.name) && inside(element, "Prose");

// A hidden field has no look, and a form may need one.
const replaceable = (element) => !is(element, "type", "hidden") && !inArticle(element);

// What people style or draw themselves, and buttons that all look alike.
const looks = () => {
	const plain = {
		button: "Button",
		dialog: "Dialog",
		h1: "Heading",
		h2: "Heading",
		input: "Field with an Input, Checkbox, Radio or Switch",
		meter: "Meter",
		progress: "Progress",
		select: "Select",
		table: "DataTable or DataGrid",
		textarea: "Textarea",
	};
	return [
		{
			name: "no-variant",
			say: "A Button without a variant is primary. Write the variant: one primary for the next step, secondary for the others.",
			find: (file) => own(file, "Button").filter((element) => !has(element, "variant")),
		},
		{
			name: "two-primaries",
			look: true,
			say: "More than one primary button in one view. Keep the one that most people need next, and make the others secondary.",
			find: (file) =>
				repeated(
					file.elements.filter(
						(element) =>
							["Button", "Link"].includes(element.component) &&
							is(element, "variant", "primary") &&
							!inside(element, ...layers),
					),
				),
		},
		{
			name: "own-style",
			say: "Styling of your own. Use Stack, Cluster, Grid or Bento with a gap, and the props of the component.",
			find: (file) =>
				file.elements.filter(
					(element) =>
						!["body", "html"].includes(element.name) &&
						((element.props.has("className") && !/^["']?baui-/u.test(text(element, "className"))) ||
							(element.props.has("style") &&
								element.component !== "Skeleton" &&
								!/^\{\s*["']--baui-/u.test(text(element, "style")))),
				),
		},
		{
			name: "own-control",
			say: ({ name }) => `A plain <${name}> has none of the look, states or names. Use ${plain[name]}.`,
			find: (file) => file.elements.filter(({ name }) => Object.hasOwn(plain, name)).filter(replaceable),
		},
		{
			name: "drawn-icon",
			say: "A drawing of your own. Take the icon from lucide-react: <Icon><Package /></Icon>.",
			find: (file) => file.elements.filter(({ name }) => name === "svg"),
		},
	];
};

// With one of these a button does something, or says why it cannot.
const working = [
	"onClick",
	"type",
	"command",
	"commandfor",
	"formAction",
	"popoverTarget",
	"disabled",
	"aria-disabled",
];

// Buttons and links that do not do what they say.
const actions = () => [
	{
		name: "idle-button",
		say: 'This Button does nothing. Give it an onClick or type="submit", or leave it out.',
		find: (file) =>
			[...own(file, "Button"), ...own(file, "IconButton"), ...own(file, "MenuItem")].filter(
				(element) => !has(element, ...working),
			),
	},
	{
		name: "not-modal",
		say: "A dialog with open but no modal leaves the page behind active, ignores Escape and loses the focus. Add modal.",
		find: (file) =>
			[...own(file, "Dialog"), ...own(file, "Drawer")].filter(
				(element) => element.props.has("open") && !has(element, "modal"),
			),
	},
	{
		name: "empty-action",
		say: "An empty function. Do what the label says, or leave the control out.",
		find: (file) =>
			file.elements.filter((element) =>
				[...element.props].some(
					([prop, { text: code }]) =>
						/^on[A-Z]/u.test(prop) && /^\(\w*\) => (?:\{\s*\}|undefined|null)$/u.test(code),
				),
			),
	},
	{
		name: "other-name",
		say: 'This aria-label leaves out the words people see, so nobody can press it by voice. Begin with them: "Mark paid, Mia".',
		find: (file) => ["Button", "Link", "MenuItem", "MenuLink"].flatMap((name) => own(file, name)).filter(leavesOut),
	},
	{
		name: "button-as-link",
		look: true,
		say: "This Button opens a page. Use a Link with the same variant: it also opens in a new tab and works without scripts.",
		find: (file) =>
			own(file, "Button").filter((element) =>
				/\blocation\.(?:assign|hash|href)\b|\bnavigate\(|\brouter\.push\(/u.test(
					text(element, "onClick") ?? "",
				),
			),
	},
	{
		name: "dead-link",
		say: "This Link leads nowhere. Write where it goes, or use a Button for something that happens on this page.",
		find: (file) => file.elements.filter((element) => is(element, "href", "#") || is(element, "href", "")),
	},
];

// Pictures and amounts that only look real.
const contents = () => [
	{
		name: "unknown-picture",
		say: "A placeholder picture from another site. Use pictures of the project, or an Avatar, an IconTile or a Sparkline.",
		find: (file) =>
			matches(file.source, /:\/\/[\w.-]*(?:placehold|picsum|dummyimage|loremflickr|unsplash|pravatar)/gu),
	},
	{
		name: "money-by-hand",
		look: true,
		say: "An amount put together by hand. Intl.NumberFormat places the sign, the point and the thousands for each language.",
		find: (file) => matches(file.source, /[€£$]\$\{|["'`][€£$]["'`]\s*\+/gu),
	},
];

export const controls = () => [...looks(), ...actions(), ...contents()];
