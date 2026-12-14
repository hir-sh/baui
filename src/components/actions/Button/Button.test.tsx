import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Button from "./Button";

it("only submits on request and exposes the real submitter", async () => {
	const user = userEvent.setup();
	const submit = vi.fn();
	const ref = createRef<HTMLButtonElement>();
	render(
		<form
			onSubmit={(event) => {
				event.preventDefault();
				submit(event.nativeEvent.submitter);
			}}
		>
			<Button className="custom">Inspect</Button>
			<Button ref={ref} type="submit" variant="primary">
				Save
			</Button>
		</form>,
	);
	const inspect = screen.getByRole("button", { name: "Inspect" });
	expect(inspect).toHaveAttribute("type", "button");
	expect(inspect.className).toBe("baui-action custom");
	await user.click(inspect);
	expect(submit).not.toHaveBeenCalled();
	const save = screen.getByRole("button", { name: "Save" });
	expect(save).toHaveAttribute("data-variant", "primary");
	await user.click(save);
	expect(submit).toHaveBeenCalledWith(ref.current);
});
