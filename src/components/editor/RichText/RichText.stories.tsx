import { editorWords } from "@stories/arabic";
import { choice, example, translated } from "@stories/example";
import { labels } from "@stories/samples";
import { mergeAttributes, Node, NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { fn } from "storybook/test";

import Badge from "@/components/data/Badge";
import Icon from "@/components/foundations/Icon";
import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import type { RichTextTool } from "@/types/editor";

import RichText from "./RichText";

export default { title: "Editor/RichText", component: RichText };

const words = {
	en: { chair: "Lounge chair", price: "€840", stock: "In stock" },
	ar: { chair: "كرسي استرخاء", price: "٨٤٠ €", stock: "متوفر" },
};

// A block of the shop: the HTML holds only its id, and the editor draws the product.
const Product = ({ extension }: { extension: { options: { lang: "ar" | "en" } } }) => {
	const { chair, price, stock } = words[extension.options.lang];
	return (
		<NodeViewWrapper>
			<Panel tone="sky">
				<Cluster justify="between">
					<Text>{chair}</Text>
					<Text tone="muted">{price}</Text>
					<Badge tone="mint">{stock}</Badge>
				</Cluster>
			</Panel>
		</NodeViewWrapper>
	);
};
const product = Node.create({
	name: "product",
	group: "block",
	atom: true,
	draggable: true,
	addOptions: () => ({ lang: "en" }),
	addAttributes: () => ({ "data-product": { default: "lounge-chair" } }),
	parseHTML: () => [{ tag: "div[data-product]" }],
	renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes)],
	addNodeView: () => ReactNodeViewRenderer(Product),
});

const bag = (
	<Icon>
		<path d="M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0" />
	</Icon>
);
const productTool = (label: string): RichTextTool => ({
	id: "product",
	label,
	icon: bag,
	place: "insert",
	onSelect: (editor) => {
		editor.chain().focus().insertContent({ type: "product" }).run();
	},
});

const store = (file: File) => Promise.resolve(URL.createObjectURL(file));

const article = `<p>A reading corner needs less room than most people think. A chair, a lamp and something to put a cup on fit into <strong>two square meters</strong>.</p>
<h2>Start with the chair</h2>
<p>Sit in it for ten minutes before you buy. We wrote more about this in <a href="https://example.com/chairs">how to choose a chair</a>.</p>
<div data-product="lounge-chair"></div>
<h2>Light from the side</h2>
<ul><li>A warm bulb</li><li>The shade at the height of your ears</li></ul>
<blockquote><p>I moved the lamp by half a meter and started reading again.</p></blockquote>
<img src="/shop/table-lamp.webp" alt="A table lamp">`;

const articleArabic = `<p>ركن القراءة يحتاج إلى مساحة أقل مما يظن معظم الناس. كرسي ومصباح ومكان للفنجان تتسع لها <strong>متران مربعان</strong>.</p>
<h2>ابدأ بالكرسي</h2>
<p>اجلس عليه عشر دقائق قبل أن تشتريه. كتبنا المزيد في <a href="https://example.com/chairs">كيف تختار كرسيًا</a>.</p>
<div data-product="lounge-chair"></div>
<ul><li>لمبة دافئة</li><li>غطاء المصباح على ارتفاع أذنيك</li></ul>`;

export const Playground = example(
	"RichText",
	{
		"aria-label": "Text of the article",
		defaultValue: article,
		extensions: [product],
		labels,
		name: "body",
		placeholder: "What do you want to tell?",
		tools: [productTool("Product")],
		onPicture: store,
	},
	(props) => <RichText {...props} />,
	{
		onBlur: choice("Log", fn()),
		onFocus: choice("Log", fn()),
		onPicture: choice("Keep the picture in the browser", store),
		onValueChange: choice("Log", fn()),
	},
);

export const Translated = translated(Playground, {
	"aria-label": "نص المقال",
	defaultValue: articleArabic,
	extensions: [product.configure({ lang: "ar" })],
	labels: editorWords,
	placeholder: "ماذا تريد أن تحكي؟",
	tools: [productTool("منتج")],
});
