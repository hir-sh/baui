// Short examples that `baui-catalog show <Name>` prints. Things that open over the page.
import {
	Button,
	Cluster,
	type CommandGroup,
	CommandPalette,
	createToasts,
	Dialog,
	Drawer,
	Field,
	Icon,
	IconButton,
	Input,
	Kbd,
	List,
	ListItem,
	Menu,
	MenuGroup,
	MenuItem,
	MenuLink,
	Popover,
	Stack,
	Text,
	Textarea,
	Toast,
	Tooltip,
} from "baui";
import { Bell, Ellipsis, Package, Search, Users } from "lucide-react";
import { useState } from "react";

export const DialogExample = () => {
	const [open, setOpen] = useState(false);
	const [refunded, setRefunded] = useState(false);
	return (
		<>
			{/* The page only opens the question. The button that really does it stands in the dialog. */}
			<Button
				aria-disabled={refunded || undefined}
				variant="secondary"
				onClick={() => {
					setOpen(!refunded);
				}}
			>
				{refunded ? "Refunded" : "Refund order"}
			</Button>
			<Dialog
				actions={
					<>
						<Button
							variant="secondary"
							onClick={() => {
								setOpen(false);
							}}
						>
							Keep order
						</Button>
						<Button
							variant="danger"
							onClick={() => {
								setRefunded(true);
								setOpen(false);
							}}
						>
							Refund €49
						</Button>
					</>
				}
				closeLabel="Close"
				description="The money goes back to the card of Aylin Kaya in three to five days."
				heading="Refund order 2048?"
				open={open}
				modal
				onOpenChange={setOpen}
			/>
		</>
	);
};

export const DrawerExample = () => {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button
				variant="secondary"
				onClick={() => {
					setOpen(true);
				}}
			>
				Add a customer
			</Button>
			{/* Keep the drawer in the page and change only `open`, so the focus returns to the button. */}
			<Drawer
				actions={
					<Button form="new-customer" type="submit" variant="primary">
						Add customer
					</Button>
				}
				closeLabel="Close"
				heading="New customer"
				open={open}
				modal
				onOpenChange={setOpen}
			>
				<form
					id="new-customer"
					onSubmit={(event) => {
						event.preventDefault();
						setOpen(false);
					}}
				>
					<Stack>
						<Field label="Name">
							{(control) => <Input {...control} autoComplete="off" name="name" required />}
						</Field>
						<Field help="Only your team sees it." label="Note">
							{(control) => <Textarea {...control} name="note" rows={4} />}
						</Field>
					</Stack>
				</form>
			</Drawer>
		</>
	);
};

export const PopoverExample = () => (
	<>
		<IconButton aria-label="News" popoverTarget="news" variant="secondary">
			<Icon>
				<Bell />
			</Icon>
		</IconButton>
		<Popover aria-label="News" id="news">
			<List variant="divided">
				<ListItem description="12 minutes ago" href="#orders/2048" title="Aylin Kaya ordered a floor lamp" />
				<ListItem description="Yesterday" href="#orders/2041" title="Order 2041 has arrived" />
			</List>
		</Popover>
	</>
);

export const TooltipExample = () => (
	<Text>
		<Tooltip tip="Without shipping and returns">Net sales</Tooltip> rose by 12%.
	</Text>
);

const messages = createToasts();

export const MenuExample = () => (
	<>
		<IconButton aria-haspopup="menu" aria-label="More for order 2048" popoverTarget="order-menu" variant="quiet">
			<Icon>
				<Ellipsis />
			</Icon>
		</IconButton>
		<Menu aria-label="More for order 2048" id="order-menu">
			<MenuItem shortcut="P" onClick={() => messages.show("Slip sent to the printer")}>
				Print packing slip
			</MenuItem>
			<MenuLink href="#customers/aylin-kaya">Open customer</MenuLink>
			<hr />
			{/* What deletes or cancels stands last. */}
			<MenuItem variant="danger" onClick={() => messages.show("Order canceled")}>
				Cancel order
			</MenuItem>
		</Menu>
		<Toast toasts={messages} />
	</>
);

export const MenuGroupExample = () => {
	const [order, setOrder] = useState("newest");
	return (
		<>
			<Button aria-haspopup="menu" popoverTarget="sort-menu" variant="secondary">
				Sort
			</Button>
			<Menu aria-label="Sort" id="sort-menu">
				<MenuGroup
					label="Sort by"
					options={[
						{ value: "newest", label: "Newest first" },
						{ value: "amount", label: "Highest amount" },
						{ value: "name", label: "Name" },
					]}
					value={order}
					onValueChange={setOrder}
				/>
			</Menu>
		</>
	);
};

const places: readonly CommandGroup[] = [
	{
		label: "Orders",
		items: [
			{ id: "2048", label: "Order 2048", hint: "Aylin Kaya", href: "#orders/2048", icon: <Package /> },
			{ id: "2047", label: "Order 2047", hint: "Jonas Weber", href: "#orders/2047", icon: <Package /> },
		],
	},
	{ label: "Pages", items: [{ id: "customers", label: "Customers", href: "#customers", icon: <Users /> }] },
];

export const CommandPaletteExample = () => (
	<Cluster>
		<Button command="show-modal" commandfor="search" startIcon={<Search />} variant="secondary">
			Search <Kbd>K</Kbd>
		</Button>
		<CommandPalette
			aria-label="Search"
			closeLabel="Close"
			empty="Nothing by that name"
			groups={places}
			id="search"
			placeholder="Search orders and pages"
			shortcut="k"
		/>
	</Cluster>
);
