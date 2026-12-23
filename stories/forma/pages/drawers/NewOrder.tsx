import * as Ui from "../../../../src";
import { type Buyer, image, type Order, products } from "../../data";
import { icon } from "../../icons";
import { customerName, useCopy, useNotify } from "../../locale";
import { Portrait } from "../../Portrait";
import { useShop } from "../../shop";

// Everyone who ordered before, most orders first.
const buyers = (history: readonly Order[]) => {
	const counts = new Map<Buyer, number>();
	for (const { customer } of history) {
		counts.set(customer, (counts.get(customer) ?? 0) + 1);
	}
	return [...counts].toSorted(([, first], [, second]) => second - first);
};

const Customer = () => {
	const t = useCopy();
	const n = t.newOrder;
	const { history } = useShop();
	return (
		<Ui.Field label={t.orders.customer} required>
			{(props) => (
				<Ui.Combobox
					{...props}
					emptyLabel={n.noCustomer}
					name="customer"
					options={buyers(history).map(([customer, count]) => ({
						value: String(customer),
						label: customerName(t, customer),
						description: t.orders.count(count),
						icon: <Portrait customer={customer} size="sm" />,
					}))}
					placeholder={n.customerPlaceholder}
					resultsLabel={n.customers}
					required
				/>
			)}
		</Ui.Field>
	);
};

const Product = () => {
	const t = useCopy();
	const n = t.newOrder;
	return (
		<Ui.Field label={t.orders.product} required>
			{(props) => (
				<Ui.Combobox
					{...props}
					emptyLabel={n.noProduct}
					name="product"
					options={products.map(({ id, price }) => ({
						value: id,
						label: t.products.names[id],
						description: t.f.money(price),
						icon: <img alt="" className="store-thumb" src={image(id)} />,
					}))}
					placeholder={n.productPlaceholder}
					required
				/>
			)}
		</Ui.Field>
	);
};

const Fields = () => {
	const n = useCopy().newOrder;
	return (
		<>
			<Customer />
			<Product />
			<Ui.Field label={n.quantity} required>
				{(props) => (
					<Ui.Input {...props} defaultValue={1} max={20} min={1} name="quantity" type="number" required />
				)}
			</Ui.Field>
			<Ui.Field help={n.notesHelp} label={n.notes}>
				{(props) => (
					<Ui.Combobox
						{...props}
						defaultValue={["fragile"]}
						emptyLabel={n.noNote}
						name="note"
						options={n.noteOptions}
						placeholder={n.notesPlaceholder}
						removeLabel={n.remove}
						multiple
					/>
				)}
			</Ui.Field>
		</>
	);
};

/** Opened from the orders page. The new order goes to the top of the list and waits to be shipped. */
export const NewOrder = () => {
	const t = useCopy();
	const notify = useNotify();
	const { add, history } = useShop();
	const save = (form: FormData) => {
		const picked = buyers(history).find(([customer]) => String(customer) === form.get("customer"));
		const product = products.findIndex(({ id }) => id === form.get("product"));
		if (picked) {
			const [customer] = picked;
			const id = add({ customer, product, quantity: Number(form.get("quantity")) });
			notify(t.newOrder.saved(id, customerName(t, customer)));
		}
	};
	return (
		<Ui.Drawer
			closeLabel={t.close}
			footer={
				<>
					<Ui.Button command="close" commandfor="new-order" variant="secondary">
						{t.newOrder.cancel}
					</Ui.Button>
					<Ui.Button form="new-order-form" startIcon={icon("check")} type="submit">
						{t.newOrder.save}
					</Ui.Button>
				</>
			}
			heading={t.newOrder.title}
			id="new-order"
			onClose={({ currentTarget }) => {
				currentTarget.querySelector("form")?.reset();
			}}
		>
			<form
				className="store-form"
				id="new-order-form"
				method="dialog"
				onSubmit={(event) => {
					save(new FormData(event.currentTarget));
				}}
			>
				<Fields />
			</form>
		</Ui.Drawer>
	);
};
