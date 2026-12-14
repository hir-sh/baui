import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import FileUpload from "./FileUpload";

it("keeps the native file target and reports all picked files through the input ref", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLInputElement>();
	const handleChange = vi.fn();
	render(<FileUpload ref={ref} accept=".csv" aria-label="Orders" name="orders" multiple onChange={handleChange} />);
	const files = [new File(["A"], "a.csv"), new File(["B"], "b.csv")];
	const target = screen.getByLabelText("Orders");
	expect(target).toHaveAttribute("type", "file");
	expect(target).toHaveAttribute("accept", ".csv");
	expect(target).toHaveClass("baui-input");
	await user.upload(target, files);
	expect(handleChange).toHaveBeenCalledTimes(1);
	expect(Array.from(ref.current?.files ?? [])).toEqual(files);
});
