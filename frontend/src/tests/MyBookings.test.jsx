import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MyBookings from "../pages/MyBookings";
import api from "../services/api";

vi.mock("../services/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockUser = { id: 2, email: "user@example.com", role: "USER" };
const mockLogout = vi.fn();

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => ({
    user: mockUser,
    isAdmin: false,
    logout: mockLogout,
    loading: false,
  }),
}));

const renderBookings = () =>
  render(
    <MemoryRouter>
      <MyBookings />
    </MemoryRouter>
  );

describe("MyBookings Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.confirm = vi.fn(() => true);
  });

  it("shows Cancel button only for upcoming CONFIRMED bookings", async () => {
    const futureDate = new Date(Date.now() + 86400000 * 5).toISOString();
    const pastDate = new Date(Date.now() - 86400000 * 5).toISOString();

    api.get.mockResolvedValueOnce({
      data: {
        bookings: [
          {
            id: 1,
            event_id: 10,
            event_name: "Upcoming Show",
            event_venue: "Arena",
            event_datetime: futureDate,
            tickets: 2,
            total_price: 100,
            status: "CONFIRMED",
            booked_at: new Date().toISOString(),
          },
          {
            id: 2,
            event_id: 11,
            event_name: "Past Show",
            event_venue: "Hall",
            event_datetime: pastDate,
            tickets: 1,
            total_price: 50,
            status: "CONFIRMED",
            booked_at: pastDate,
          },
        ],
      },
    });
    api.post.mockResolvedValueOnce({ data: { status: "CANCELLED" } });

    renderBookings();

    await waitFor(() => {
      expect(screen.getByText("Upcoming Show")).toBeInTheDocument();
      expect(screen.getByText("Past Show")).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole("button", { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    fireEvent.click(cancelButtons[0]);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/bookings/1/cancel");
      expect(screen.getByText("CANCELLED")).toBeInTheDocument();
    });
  });
});
