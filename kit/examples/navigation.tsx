// Short examples that `baui-catalog show <Name>` prints. Ways through pages, steps and parts.
import {
	Breadcrumb,
	BreadcrumbItem,
	Cluster,
	DescriptionList,
	Heading,
	Icon,
	IconLink,
	Link,
	Pagination,
	PaginationLink,
	Panel,
	Sidebar,
	SidebarGroup,
	SidebarLink,
	Step,
	Stepper,
	Tabs,
	Timeline,
	TimelineItem,
	Tree,
} from "baui";
import { ArrowLeft, House, Package } from "lucide-react";
import { useState } from "react";

export const BreadcrumbExample = () => (
	<Breadcrumb aria-label="Where you are">
		<BreadcrumbItem>
			<Link href="#products">Products</Link>
		</BreadcrumbItem>
		<BreadcrumbItem>
			<Link href="#products/lamps">Lamps</Link>
		</BreadcrumbItem>
		{/* The open page is plain text. It leads nowhere. */}
		<BreadcrumbItem active>Halm floor lamp</BreadcrumbItem>
	</Breadcrumb>
);

export const PaginationExample = () => {
	const [page, setPage] = useState(1);
	const size = 20;
	const total = 312;
	return (
		<Pagination
			aria-label="Pages of orders"
			count={Math.ceil(total / size)}
			nextLabel="Next page"
			page={page}
			previousLabel="Previous page"
			range={`${String((page - 1) * size + 1)}–${String(Math.min(page * size, total))} of ${String(total)} orders`}
			onPageChange={setPage}
		/>
	);
};

export const IconLinkExample = () => (
	<Cluster gap="sm">
		<IconLink aria-label="Back to all orders" href="#orders">
			<Icon>
				<ArrowLeft />
			</Icon>
		</IconLink>
		<Heading level={1} size={2}>
			Order 2048
		</Heading>
	</Cluster>
);

export const PaginationLinkExample = () => (
	<Pagination aria-label="Years">
		<PaginationLink href="#2024">2024</PaginationLink>
		<PaginationLink href="#2025">2025</PaginationLink>
		<PaginationLink href="#2026" active>
			2026
		</PaginationLink>
	</Pagination>
);

export const StepperExample = () => (
	<Stepper aria-label="Book a repair">
		{/* A finished step is a link, so people can go back and change it. */}
		<Step description="Flat tire" href="#problem" status="complete" statusLabel="Done">
			Problem
		</Step>
		<Step active>Day and time</Step>
		<Step>Your details</Step>
	</Stepper>
);

export const TabsExample = () => (
	<Tabs
		aria-label="Order 2048"
		items={[
			{
				id: "items",
				label: "Items",
				panel: (
					<DescriptionList>
						<div>
							<dt>Halm floor lamp</dt>
							<dd>€189</dd>
						</div>
						<div>
							<dt>Shipping</dt>
							<dd>€9</dd>
						</div>
					</DescriptionList>
				),
			},
			{
				id: "history",
				label: "History",
				panel: (
					<Timeline>
						<TimelineItem dateTime="2026-12-14T09:12" time="Today, 9:12">
							Ordered
						</TimelineItem>
						<TimelineItem dateTime="2026-12-14T09:13" time="Today, 9:13">
							Paid by card
						</TimelineItem>
					</Timeline>
				),
			},
		]}
	/>
);

export const TreeExample = () => {
	const [folder, setFolder] = useState<string>("invoices");
	return (
		<Tree
			aria-label="Folders"
			defaultExpanded={["office"]}
			items={[
				{
					id: "office",
					label: "Office",
					children: [
						{ id: "invoices", label: "Invoices" },
						{ id: "contracts", label: "Contracts" },
					],
				},
				{ id: "photos", label: "Photos" },
			]}
			value={folder}
			onValueChange={setFolder}
		/>
	);
};

export const SidebarGroupExample = () => (
	<Panel>
		<Sidebar aria-label="Pages" closeLabel="Close menu" id="more-pages" menuLabel="Menu">
			<SidebarLink
				href="#home"
				icon={
					<Icon>
						<House />
					</Icon>
				}
			>
				Home
			</SidebarLink>
			<SidebarGroup
				icon={
					<Icon>
						<Package />
					</Icon>
				}
				label="Products"
				open
			>
				<SidebarLink href="#catalog" active>
					Catalog
				</SidebarLink>
				<SidebarLink href="#stock">Stock</SidebarLink>
			</SidebarGroup>
		</Sidebar>
	</Panel>
);
