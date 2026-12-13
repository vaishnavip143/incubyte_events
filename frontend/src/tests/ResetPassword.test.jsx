import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ResetPassword from "../pages/ResetPassword";
import api from "../services/api";

vi.mock("../services/api", () => ({
  default: {
    post: vi.fn(),
  },
}));

const renderResetPassword = (initialEntry = "/reset-password?token=abc-123") =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ResetPassword />
    </MemoryRouter>
  );

describe("ResetPassword Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates matching passwords before calling API", async () => {
    renderResetPassword();

    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: "newPass123" },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "different123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /reset password/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/passwords do not match/i);
    });
    expect(api.post).not.toHaveBeenCalled();
  });

  it("sends token from URL and new_password payload to API and shows success", async () => {
    api.post.mockResolvedValueOnce({ data: { message: "Password reset" } });

    renderResetPassword("/reset-password?token=valid-token-xyz");

    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: "newSecurePass123" },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "newSecurePass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /reset password/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/auth/reset-password", {
        token: "valid-token-xyz",
        new_password: "newSecurePass123",
      });
      expect(screen.getByText(/password reset!/i)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /go to login/i })).toHaveAttribute("href", "/login");
    });
  });

  it("renders manual token field when URL has no token query param", async () => {
    api.post.mockResolvedValueOnce({ data: { message: "Password reset" } });

    renderResetPassword("/reset-password");

    fireEvent.change(screen.getByLabelText(/reset token/i), {
      target: { value: "manual-token-999" },
    });
    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: "newSecurePass123" },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "newSecurePass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /reset password/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/auth/reset-password", {
        token: "manual-token-999",
        new_password: "newSecurePass123",
      });
    });
  });

  it("shows API error message when token is invalid or expired", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Invalid or expired reset token" } },
    });

    renderResetPassword("/reset-password?token=bad-token");

    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: "newSecurePass123" },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "newSecurePass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /reset password/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/invalid or expired reset token/i);
    });
  });
});
