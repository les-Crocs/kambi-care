import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router";
import { LoginPage } from "./LoginPage";

const mockNavigate = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("renders the login form and quick demo accounts", () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/staff email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in to queue/i })).toBeInTheDocument();
    expect(screen.getByText(/quick demo accounts/i)).toBeInTheDocument();
    expect(screen.getByText(/officer1@kambicare.org/i)).toBeInTheDocument();
  });

  it("populates demo credentials when clicking quick account buttons", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const officerButton = screen.getByText(/officer1@kambicare.org/i);
    await user.click(officerButton);

    expect(screen.getByLabelText(/staff email/i)).toHaveValue("officer1@kambicare.org");
    expect(screen.getByLabelText(/password/i)).toHaveValue("Password123!");
  });

  it("stores token and user profile on successful login and navigates to queue", async () => {
    const user = userEvent.setup();
    const fakeResponse = {
      token: "fake-jwt-token-xyz",
      user: {
        id: "usr_1",
        name: "Grace Achieng",
        email: "officer1@kambicare.org",
        role: "FOLLOW_UP_OFFICER",
      },
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(fakeResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/staff email/i), "officer1@kambicare.org");
    await user.type(screen.getByLabelText(/password/i), "Password123!");
    await user.click(screen.getByRole("button", { name: /sign in to queue/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
      expect(localStorage.getItem("kambi_token")).toBe("fake-jwt-token-xyz");
      expect(localStorage.getItem("kambi_user")).toContain("Grace Achieng");
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });

    fetchSpy.mockRestore();
  });

  it("displays error message on invalid credentials", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { code: "UNAUTHORIZED", message: "Invalid credentials" } }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/staff email/i), "officer1@kambicare.org");
    await user.type(screen.getByLabelText(/password/i), "wrongpass");
    await user.click(screen.getByRole("button", { name: /sign in to queue/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByText(/invalid email or password/i)).toBeInTheDocument();
    });

    fetchSpy.mockRestore();
  });
});
