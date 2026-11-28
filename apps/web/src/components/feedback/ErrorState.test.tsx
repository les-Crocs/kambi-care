import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../lib/api/errors";
import { ErrorState } from "./ErrorState";

describe("ErrorState", () => {
  it("shows the error code as an alert", () => {
    render(<ErrorState error={new ApiError("REFERRAL_NOT_FOUND", 404)} />);
    expect(screen.getByRole("alert")).toHaveTextContent("REFERRAL_NOT_FOUND");
  });

  it("never shows a raw exception message", () => {
    render(<ErrorState error={new Error("TypeError at Patient Jane Example, stack…")} />);
    expect(screen.getByRole("alert")).toHaveTextContent("UNKNOWN_ERROR");
    expect(screen.queryByText(/Jane/)).not.toBeInTheDocument();
  });

  it("calls onRetry", async () => {
    const onRetry = vi.fn();
    render(<ErrorState error={new ApiError("HTTP_500", 500)} onRetry={onRetry} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
