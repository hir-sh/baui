const cells = (columns: number, extra = "") => `<thead><tr>${`<th${extra}>A</th>`.repeat(columns)}</tr></thead>`;

// For each rule what it finds, and what comes close to it and is fine.
export const samples: Record<string, { wrong: string[]; fine: string[] }> = {
	"no-variant": {
		wrong: ["<Button onClick={save}>Save</Button>"],
		fine: ['<Button variant="quiet" onClick={save}>Save</Button>', "<Button {...props}>Save</Button>"],
	},
	"two-primaries": {
		wrong: [
			'<p><Button variant="primary" onClick={a} /><Link href="/b" variant="primary" /></p>',
			"<p><Button variant={\"primary\"} onClick={a} /><Button variant={'primary'} onClick={b} /></p>",
		],
		fine: [
			'<p><Button variant="primary" onClick={a} /><Dialog actions={<Button variant="primary" onClick={b} />} /></p>',
			'<p><Button variant="primary" onClick={a} /><Button variant="secondary" onClick={b} /></p>',
			'[<Button variant="primary" onClick={a} />, <Button variant="primary" onClick={b} />]',
		],
	},
	"own-style": {
		wrong: [
			'<Panel className="wide" />',
			"<p style={{ margin: 4 }} />",
			"<Panel className={wide} />",
			'<Panel className="my-baui-panel" />',
			'<p style={{\n"--own": 1 }} />',
		],
		fine: [
			'<p className="baui-sr" />',
			'<Theme style={{ "--baui-primary": "#2f6b4f" }} />',
			"<Theme style={{'--baui-primary': color}} />",
			"<p className={'baui-sr'} />",
			'<Skeleton style={{ inlineSize: "40%" }} />',
			"<html className={dmSans.variable} />",
			"<body className={dmSans.className} />",
		],
	},
	"own-control": {
		wrong: ["<button />", "<table />", '<input type="text" />', "<h1>Orders</h1>", "<Prose><button /></Prose>"],
		fine: [
			'<input name="period" type="hidden" />',
			"<h3>Today</h3>",
			"<form />",
			"<p />",
			"<Prose><section><h2>Returns</h2></section><table /></Prose>",
		],
	},
	"drawn-icon": { wrong: ["<svg><path d={d} /></svg>"], fine: ["<Icon><Package /></Icon>"] },
	"not-modal": {
		wrong: ["<Dialog open={open} />", "<Drawer open={open} onOpenChange={setOpen} />"],
		fine: ["<Dialog modal open={open} />", '<Drawer id="cart" />', "<Drawer {...props} open={open} />"],
	},
	"idle-button": {
		wrong: [
			'<Button variant="secondary">Save</Button>',
			'<IconButton aria-label="Print" />',
			"<MenuItem>Print</MenuItem>",
		],
		fine: [
			'<Button type="submit" variant="primary">Save</Button>',
			'<Button disabled variant="secondary">Save</Button>',
			'<Button aria-disabled tip="The mug is not in the box yet" variant="primary">Mark as packed</Button>',
			'<IconButton {...props} aria-label="Print" />',
			...["command", "commandfor", "formAction", "popoverTarget"].map(
				(prop) => `<Button ${prop}={value} variant="secondary">Save</Button>`,
			),
		],
	},
	"other-name": {
		wrong: [
			'<Link aria-label="Order 12" href="/12">Details</Link>',
			[
				"<Button aria-label={`Mark $",
				'{name} as paid`} variant="quiet" onClick={a}><Icon><Check /></Icon>Mark paid</Button>',
			].join(""),
			"<MenuItem aria-label={'Remove Mia'} onClick={a}>Delete</MenuItem>",
			'<MenuLink aria-label={"All"} href="/all">Orders</MenuLink>',
			'<Button aria-label="All orders" variant="quiet" onClick={a}>Show {n} orders</Button>',
			'<Button aria-label="Orders to show" variant="quiet" onClick={a}>Show {n} orders</Button>',
			'<Button aria-label="Log in" variant="quiet" onClick={a}>Login</Button>',
		],
		fine: [
			'<Link aria-label="Order 12, details" href="/12">Details</Link>',
			[
				"<Button aria-label={`Mark paid, $",
				'{name}`} variant="quiet" onClick={a}>\n\tMark\n\tpaid\n</Button>',
			].join(""),
			[
				"<Button aria-label={`Show $",
				'{n} more orders`} variant="quiet" onClick={a}>Show {n} more</Button>',
			].join(""),
			'<Button aria-label="Show all orders" variant="quiet" onClick={a}>Show <b>all</b> orders</Button>',
			'<Button aria-label="Close" variant="quiet" onClick={a}><Icon><X /></Icon></Button>',
			'<Button aria-label="Pause the music" variant="quiet" onClick={a}>{here ? "Stop" : "Go"}</Button>',
			'<Button aria-label={title} variant="quiet" onClick={a}>Open</Button>',
			'<Button aria-label={title || "All"} variant="quiet" onClick={a}>Open</Button>',
			'<Button aria-label={"All" + title} variant="quiet" onClick={a}>Open</Button>',
			'<Button variant="quiet" onClick={a}>Open</Button>',
			'<Panel aria-label="Today">Nothing planned</Panel>',
		],
	},
	"empty-action": {
		wrong: [
			'<Button variant="quiet" onClick={() => {}} />',
			"<Panel onClose={() => undefined} />",
			"<Panel onClose={(event) => { }} />",
		],
		fine: [
			"<Panel onClose={() => { close(); }} />",
			"<Panel render={() => null} />",
			"<Panel onClose={() => nullify()} />",
		],
	},
	"button-as-link": {
		wrong: [
			'<Button variant="secondary" onClick={() => { location.href = "/a"; }} />',
			'<Button variant="secondary" onClick={() => navigate("/a")} />',
			'<Button variant="secondary" onClick={() => router.push("/a")} />',
		],
		fine: ['<Button variant="secondary" onClick={() => { move(location); }} />'],
	},
	"dead-link": { wrong: ['<Link href="#" />', '<a href="" />'], fine: ['<Link href="#orders" />'] },
	"unknown-picture": {
		wrong: ['<img alt="" src="https://images.unsplash.com/photo-1" />'],
		fine: ['<img alt="" src="/photos/unsplash.jpg" />'],
	},
	"money-by-hand": {
		wrong: ["`€$" + "{total}`", '"$" + total'],
		fine: ["`$" + "{total} orders`", '"€49"'],
	},
	"panel-in-panel": {
		wrong: ["<Panel><Stack><Panel /></Stack></Panel>"],
		fine: ["<Panel><Dialog><Panel /></Dialog></Panel>", "<p><Panel /><Panel /></p>"],
	},
	"nameless-panel": {
		wrong: ["<Panel><PanelHeader><Heading>Orders</Heading></PanelHeader></Panel>"],
		fine: [
			'<Panel aria-labelledby="orders"><PanelHeader /></Panel>',
			"<Panel {...props}><PanelHeader /></Panel>",
			"<Panel><p>Hello</p></Panel>",
			"<PanelHeader />",
		],
	},
	"nameless-table": {
		wrong: ["<DataTable />", "<DataGrid rows={rows} />"],
		fine: ['<DataTable aria-label="Orders" />', "<DataTable><caption>Orders</caption></DataTable>"],
	},
	"two-titles": {
		wrong: ["<p><Heading level={1} /><Heading level={1} /></p>"],
		fine: [
			"<p><Heading level={1} /><Heading level={2} /></p>",
			"<p><Heading level={1} /><Dialog><Heading level={1} /></Dialog></p>",
		],
	},
	"table-on-phones": {
		wrong: [
			`<DataTable aria-label="A">${cells(4)}</DataTable>`,
			`<DataTable aria-label="A" compact>${cells(4)}</DataTable>`,
			`<DataTable aria-label="A" compact>${cells(4)}<tbody><Button variant="quiet" onClick={a} /></tbody></DataTable>`,
			`<DataTable aria-label="A">${cells(4)}<tbody>{rows.map((row) => <Row {...row} />)}</tbody></DataTable>`,
		],
		fine: [
			`<DataTable aria-label="A" compact>${cells(4)}<tbody>{rows.map((row) => <Row {...row} />)}</tbody></DataTable>`,
			`<DataTable aria-label="A" compact>${cells(4, ' data-cell="field"')}</DataTable>`,
			`<DataTable aria-label="A" stickyColumn="first">${cells(4)}</DataTable>`,
			`<DataTable aria-label="A">${cells(3)}</DataTable>`,
		],
	},
	"list-in-cell": {
		wrong: [
			'<DataTable aria-label="A"><tr><td>{day.map((entry) => <p>{entry}</p>)}</td></tr></DataTable>',
			'<DataTable aria-label="A"><tr><td><List>{day.map((entry) => <p>{entry}</p>)}</List></td></tr></DataTable>',
		],
		fine: [
			'<DataTable aria-label="A">{rows.map((row) => <tr><td><b>{row.name}</b></td></tr>)}</DataTable>',
			'<DataTable aria-label="A"><tr><td>{late ? <b>Late</b> : null}</td></tr></DataTable>',
		],
	},
	"grid-on-phones": {
		wrong: ['<DataGrid aria-label="A" columns={[{ id: "a", header: "A" }]} />'],
		fine: [
			'<DataGrid aria-label="A" columns={[{ id: "a", header: "A", slot: "primary" }]} />',
			'<DataGrid aria-label="A" columns={columns} />',
		],
	},
	"many-alerts": {
		wrong: ["<p><Alert /><Alert /></p>"],
		fine: ["<Alert />", "<p><Alert /><Dialog><Alert /></Dialog></p>"],
	},
	"bento-gap": {
		wrong: [
			"<Bento><BentoItem columns={8} /><BentoItem columns={3} /></Bento>",
			"<Bento><BentoItem columns={8} /><BentoItem columns={6} /><BentoItem columns={6} /></Bento>",
			"<Bento><BentoItem columns={4} /><BentoItem /></Bento>",
			"<Bento>{/* The day */}<BentoItem columns={8} />{}</Bento>",
		],
		fine: [
			"<Bento><BentoItem columns={8} /><BentoItem columns={4} /><BentoItem columns={12} /></Bento>",
			"<Bento><BentoItem /><BentoItem /></Bento>",
			"<Bento><BentoItem columns={8} />{side}</Bento>",
			"<Bento><BentoItem columns={8} rows={2} /><BentoItem columns={4} /><BentoItem columns={4} /></Bento>",
			"<Bento>{tiles.map((tile) => <BentoItem columns={5} />)}</Bento>",
			"<Bento><BentoItem columns={wide ? 8 : 4} /></Bento>",
			"<Bento />",
		],
	},
	"equal-tiles": {
		wrong: [`<Bento>${"<BentoItem columns={3} />".repeat(4)}</Bento>`],
		fine: [
			`<Bento>${"<BentoItem columns={4} />".repeat(3)}</Bento>`,
			"<Bento><BentoItem columns={3} /><BentoItem columns={2} /><BentoItem columns={3} /><BentoItem columns={4} /></Bento>",
			// Two of the four stand beside the tall tile, and two below it.
			`<Bento><BentoItem columns={6} rows={2} /><BentoItem columns={6} />${"<BentoItem columns={3} />".repeat(4)}<BentoItem columns={6} /></Bento>`,
		],
	},
	"same-tone": {
		wrong: [
			'<Bento><BentoItem columns={6}><Card tone="mint" /></BentoItem><BentoItem columns={6}><Card tone="mint" /></BentoItem></Bento>',
			'<Bento><BentoItem columns={6}><Panel tone="mint" /></BentoItem><BentoItem columns={6}><Card tone="mint" /></BentoItem></Bento>',
		],
		fine: [
			'<Bento><BentoItem columns={6}><Card tone="mint" /></BentoItem><BentoItem columns={6}><Card tone="sky" /></BentoItem></Bento>',
			"<Bento><BentoItem columns={6}><Card /></BentoItem><BentoItem columns={6}><Card /></BentoItem></Bento>",
			// The third tile stands beside the tall one, and the fourth starts the next row.
			'<Bento><BentoItem columns={4} /><BentoItem columns={8} rows={2} /><BentoItem columns={4}><Card tone="mint" /></BentoItem><BentoItem columns={3}><Card tone="mint" /></BentoItem><BentoItem columns={9} /></Bento>',
			// The end of a row and the start of the next one.
			'<Bento><BentoItem columns={8} /><BentoItem columns={4}><Card tone="mint" /></BentoItem><BentoItem columns={4}><Card tone="mint" /></BentoItem><BentoItem columns={8} /></Bento>',
			'<Bento><BentoItem columns={6}><Panel actions={<Card tone="mint" />} /></BentoItem><BentoItem columns={6}><Card tone="mint" /></BentoItem></Bento>',
		],
	},
};
