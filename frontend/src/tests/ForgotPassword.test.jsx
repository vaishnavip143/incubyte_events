import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ForgotPassword from "../pages/ForgotPassword";
import api from "../services/api";

vi.mock("../services/api", () => ({
  default: {
    post: vi.fn(),
  },
}));

const renderForgotPassword = () =>
  render(
    <MemoryRouter>
      <ForgotPassword />
    </MemoryRouter>
  );

describe("ForgotPassword Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders email input and submit button", () => {
    renderForgotPassword();

    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send reset link/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute("href", "/login");
  });

  it("submits email and displays confirmation screen on success", async () => {
    api.post.mockResolvedValueOnce({ data: { message: "Sent" } });

    renderForgotPassword();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "alice@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/auth/forgot-password", {
        email: "alice@example.com",
      });
      expect(screen.getByText(/check your inbox!/i)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /have a token\? reset now/i })).toHaveAttribute(
        "href",
        "/reset-password"
      );
    });
  });

  it("shows direct reset link when dev_reset_token is returned", async () => {
    api.post.mockResolvedValueOnce({
      data: { message: "Sent", dev_reset_token: "dev-tok-123" },
    });

    renderForgotPassword();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "alice@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    await waitFor(() => {
      expect(screen.getByRole("link", { name: /reset password now/i })).toHaveAttribute(
        "href",
        "/reset-password?token=dev-tok-123"
      );
    });
  });

  it("shows error alert when request fails", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Service unavailable" } },
    });

    renderForgotPassword();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "alice@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/service unavailable/i);
    });
  });
});
