import { useState } from "react";

import * as Ui from "../../../src";
import { periods } from "../chart";
import { products } from "../data";
import { icon } from "../icons";
import { type Copy, useCopy } from "../locale";
import { Bestseller, Term } from "../Overview";
import { ProductDrawer } from "./drawers/ProductDrawer";

const tree = [
	["audio", ["headphones", "earbuds", "speakers"]],
	["wearables", ["watches", "eyewear", "shoes"]],
	["bags", []],
	["accessories", ["cases"]],
] as const;
type Group = (typeof tree)[number][0] | (typeof tree)[number][1][number];
type Category = "all" | Group;
const categories: readonly Category[] = ["all", ...tree.flatMap(([id, children]) => [id, ...children])];

const nameOf = (t: Copy, category: Category) => (category === "all" ? t.products.all : t.products.category[category]);
const parentOf = (category: Category) =>
	tree.find(([, children]) => (children as readonly string[]).includes(category))?.[0];
const within = (category: Category, product: Category) =>
	category === "all" || category === product || parentOf(product) === category;

const Categories = ({ onChange, value }: { value: Category; onChange: (value: Category) => void }) => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="categories-title" className="desktop">
			<Ui.PanelHeader>
				<Ui.Heading id="categories-title">{t.products.categories}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Tree
				aria-label={t.products.categories}
				defaultExpanded={["audio"]}
				items={[
					{ id: "all", label: t.products.all, icon: icon("grid") },
					...tree.map(([id, children]) => ({
						id,
						label: t.products.category[id],
						icon: icon("folder"),
						...(children.length && {
							children: children.map((child) => ({ id: child, label: t.products.category[child] })),
						}),
					})),
				]}
				value={value}
				onValueChange={(id) => {
					const next = categories.find((category) => category === id);
					if (next !== undefined) {
						onChange(next);
					}
				}}
			/>
		</Ui.Panel>
	);
};

const Trail = ({ onChange, value }: { value: Group; onChange: (value: Category) => void }) => {
	const t = useCopy();
	const parent = parentOf(value);
	const steps: Category[] = ["all", ...(parent ? [parent] : [])];
	return (
		<Ui.Breadcrumb aria-label={t.products.trail}>
			{steps.map((step) => (
				<Ui.BreadcrumbItem key={step}>
					<a
						href="#products"
						onClick={() => {
							onChange(step);
						}}
					>
						{nameOf(t, step)}
					</a>
				</Ui.BreadcrumbItem>
			))}
			<Ui.BreadcrumbItem active>{nameOf(t, value)}</Ui.BreadcrumbItem>
		</Ui.Breadcrumb>
	);
};

const Catalog = ({ category, onChange }: { category: Category; onChange: (value: Category) => void }) => {
	const t = useCopy();
	const { fortnight, week } = periods(t);
	const shown = products.filter((product) => within(category, product.category));
	return (
		<Ui.Panel aria-labelledby="catalog-title" className="store-catalog">
			{category !== "all" && <Trail value={category} onChange={onChange} />}
			<Ui.PanelHeader>
				<Ui.Heading id="catalog-title">{nameOf(t, category)}</Ui.Heading>
				<Ui.Button command="show-modal" commandfor="new-product" startIcon={icon("plus")}>
					{t.products.add}
				</Ui.Button>
			</Ui.PanelHeader>
			<div className="phone store-pick">
				<Ui.Select
					aria-label={t.products.categories}
					value={category}
					onChange={(event) => {
						onChange(categories.find((item) => item === event.currentTarget.value) ?? "all");
					}}
				>
					{categories.map((item) => (
						<option key={item} value={item}>
							{item === "all" ? t.products.anyCategory : nameOf(t, item)}
						</option>
					))}
				</Ui.Select>
			</div>
			<Ui.Text className="store-period" size="sm" tone="muted">
				<Term long={t.products.period(fortnight.range)} short={t.products.period(week.range)} />
			</Ui.Text>
			<Ui.ProductList aria-label={t.products.byRevenue} expanded>
				{shown.map((item) => (
					<Bestseller key={item.id} item={item} price={t.f.money(item.price)} />
				))}
			</Ui.ProductList>
		</Ui.Panel>
	);
};

export const Products = () => {
	const [category, setCategory] = useState<Category>("all");
	return (
		<section className="store-page" id="products" tabIndex={-1}>
			<div className="store-shelf">
				<Categories value={category} onChange={setCategory} />
				<Catalog category={category} onChange={setCategory} />
			</div>
			<ProductDrawer />
		</section>
	);
};
