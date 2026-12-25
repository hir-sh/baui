import { useState } from "react";

import * as Ui from "../../../src";
import { type Group, groupNames, groups } from "../data/products";
import { icon, PageHead } from "../parts";
import { go, useRoute } from "../route";
import { useShop } from "../shop";
import { useText } from "../text";
import { ProductForm } from "./ProductForm";
import { ProductPage } from "./ProductPage";
import { inOrder, type Order, Sort } from "./Sort";
import { Table } from "./Table";
import { Tiles } from "./Tiles";

const Groups = ({ group, onChange }: { group: Group | undefined; onChange: (group: Group | undefined) => void }) => {
	const { of, say } = useText();
	return (
		<Ui.ChipGroup aria-label={say("Group", "المجموعة")}>
			<Ui.Chip
				checked={group === undefined}
				name="group"
				type="radio"
				onChange={() => {
					onChange(undefined);
				}}
			>
				{say("All", "الكل")}
			</Ui.Chip>
			{groupNames.map((name) => (
				<Ui.Chip
					key={name}
					checked={group === name}
					name="group"
					type="radio"
					onChange={() => {
						onChange(name);
					}}
				>
					{of(groups[name])}
				</Ui.Chip>
			))}
		</Ui.ChipGroup>
	);
};

export const Products = () => {
	const { say } = useText();
	const { id } = useRoute();
	const [view, setView] = useState("tiles");
	const [group, setGroup] = useState<Group>();
	const [order, setOrder] = useState<Order>("sold");
	const { catalog } = useShop();
	const product = catalog.find((item) => item.id === id);
	if (product) {
		return <ProductPage key={product.id} product={product} />;
	}
	const list = catalog.filter((item) => group === undefined || item.group === group);
	return (
		<Ui.Stack>
			<PageHead
				actions={
					<Ui.Link href="#products/new" variant="primary">
						{icon("plus")} {say("New product", "منتج جديد")}
					</Ui.Link>
				}
			>
				{say("Products", "المنتجات")}
			</PageHead>
			<Ui.Cluster justify="between">
				<Groups group={group} onChange={setGroup} />
				<Ui.Cluster>
					{view === "tiles" && <Sort value={order} onChange={setOrder} />}
					<Ui.Segmented
						aria-label={say("View", "طريقة العرض")}
						options={[
							{ label: say("Pictures", "صور"), value: "tiles" },
							{ label: say("List", "قائمة"), value: "table" },
						]}
						value={view}
						onValueChange={setView}
					/>
				</Ui.Cluster>
			</Ui.Cluster>
			{view === "tiles" ? <Tiles list={inOrder(list, order)} /> : <Table list={list} />}
			<ProductForm
				open={id === "new"}
				onClose={() => {
					go("products");
				}}
			/>
		</Ui.Stack>
	);
};
