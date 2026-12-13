import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminDashboard from "../pages/AdminDashboard";
import api from "../services/api";

vi.mock("../services/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockAdminUser = { id: 1, email: "admin@eventticket.com", role: "ADMIN" };
const mockLogout = vi.fn();

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => ({
    user: mockAdminUser,
    isAdmin: true,
    logout: mockLogout,
    loading: false,
  }),
}));

const sampleEvent = {
  id: 10,
  event_code: "EVT10",
  name: "Tech Summit",
  venue: "Pune",
  category: "Tech",
  event_datetime: "2027-01-15T10:00:00Z",
  ticket_price: 50,
  total_seats: 100,
  available_seats: 80,
};

const renderDashboard = () =>
  render(
    <MemoryRouter>
      <AdminDashboard />
    </MemoryRouter>
  );

describe("AdminDashboard Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.confirm = vi.fn(() => true);
  });

  it("allows admin to add seats to an event", async () => {
    api.get.mockResolvedValueOnce({ data: { events: [sampleEvent] } });
    api.post.mockResolvedValueOnce({
      data: { ...sampleEvent, total_seats: 120, available_seats: 100 },
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText("Tech Summit")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /\+ add seats/i }));
    fireEvent.change(screen.getByLabelText(/seats to add for tech summit/i), {
      target: { value: "20" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/events/10/add-seats", {
        seats: 20,
      });
      expect(screen.getByText("100 / 120")).toBeInTheDocument();
    });
  });

  it("allows admin to delete an event and removes it from table", async () => {
    api.get.mockResolvedValueOnce({ data: { events: [sampleEvent] } });
    api.delete.mockResolvedValueOnce({ status: 204 });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText("Tech Summit")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith("/api/events/10");
      expect(screen.queryByText("Tech Summit")).not.toBeInTheDocument();
    });
  });
});
