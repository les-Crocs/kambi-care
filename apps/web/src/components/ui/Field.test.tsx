import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SelectField, TextField } from "./Field";

describe("form fields", () => {
  it("links the label, hint and error to the control", () => {
    render(<TextField label="Note" hint="Optional" error="Too long" />);
    const input = screen.getByLabelText("Note");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Optional Too long");
  });

  it("is not marked invalid without an error", () => {
    render(
      <SelectField label="Channel" required>
        <option value="call">Call</option>
      </SelectField>,
    );
    const select = screen.getByLabelText(/Channel/);
    expect(select).not.toHaveAttribute("aria-invalid");
    expect(select).toBeRequired();
  });
});
