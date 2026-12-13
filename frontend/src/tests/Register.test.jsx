import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Register from "../pages/Register";
import api from "../services/api";

const mockNavigate = vi.fn();

vi.mock("../services/api", () => ({
  default: {
    post: vi.fn(),
  },
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const renderRegister = () =>
  render(
    <MemoryRouter>
      <Register />
    </MemoryRouter>
  );

describe("Register Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits registration form and navigates to login on success", async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1, email: "jane@example.com" } });

    renderRegister();

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Jane Doe" },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "jane@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "securePass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/auth/register", {
        name: "Jane Doe",
        email: "jane@example.com",
        password: "securePass123",
      });
      expect(mockNavigate).toHaveBeenCalledWith("/login");
    });
  });

  it("displays error alert when registration fails", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Email already registered" } },
    });

    renderRegister();

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Jane Doe" },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "jane@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "securePass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/email already registered/i);
    });
  });
});
