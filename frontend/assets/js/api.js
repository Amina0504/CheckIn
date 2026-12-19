import { API_BASE_URL } from "./config.js";
import { loadStore, saveStore, nextId, calculateReservationBill } from "./store.js";
import { IntervalScheduler } from "./dsa.js";

export let isOfflineMode = false;

export async function apiRequest(path, options = {}) {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers
      },
      ...options
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      // HTTP error from server (400, 401, 409, 500) - throw directly, do NOT fallback
      const err = new Error(data.message || `Request failed (${response.status})`);
      err.status = response.status;
      err.isApiError = true;
      throw err;
    }
    isOfflineMode = false;
    return data;
  } catch (err) {
    if (err.isApiError) throw err;
    // Network / Server unreachable -> graceful local HMS fallback
    isOfflineMode = true;
    return handleLocalFallback(path, options);
  }
}

function handleLocalFallback(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const store = loadStore();

  if (path === "/auth/signup" && method === "POST") {
    if (!body.username || !body.email || !body.password || !body.fullName) {
      throw new Error("All fields are required.");
    }
    const users = JSON.parse(localStorage.getItem("checkin_demo_users") || "[]");
    if (users.some((u) => u.username === body.username || u.email === body.email)) {
      throw new Error("Username or email already exists.");
    }
    const newUser = {
      id: users.length + 2,
      username: body.username,
      email: body.email,
      fullName: body.fullName,
      role: body.role || "Receptionist",
      password: body.password
    };
    users.push(newUser);
    localStorage.setItem("checkin_demo_users", JSON.stringify(users));
    return { user: { id: newUser.id, username: newUser.username, email: newUser.email, fullName: newUser.fullName, role: newUser.role } };
  }

  if (path === "/auth/login" && method === "POST") {
    const users = JSON.parse(localStorage.getItem("checkin_demo_users") || "[]");
    const found = users.find((u) => (u.username === body.username || u.email === body.username) && u.password === body.password);
    if (found) {
      return { user: { id: found.id, username: found.username, email: found.email, fullName: found.fullName, role: found.role } };
    }
    if (body.username === "manager" && body.password === "checkin123") {
      return { user: { id: 1, username: "manager", fullName: "Tariq Mahmood", role: "Manager" } };
    }
    throw new Error("Invalid username or password.");
  }

  if (path === "/auth/logout" && method === "POST") return { ok: true };
  if (path === "/guests" && method === "GET") return store.guests;
  if (path === "/guests" && method === "POST") {
    const created = { GuestID: nextId(store.guests, "GuestID"), ...body };
    store.guests.unshift(created);
    saveStore(store);
    return created;
  }

  if (path === "/rooms" && method === "GET") {
    return store.rooms.map((r) => {
      const rt = store.roomTypes.find((t) => t.RoomTypeID === r.RoomTypeID) || {};
      return { ...r, TypeName: rt.TypeName, MaxOccupancy: rt.MaxOccupancy, BasePrice: rt.BasePrice };
    });
  }
  if (path.startsWith("/rooms/") && path.endsWith("/status") && method === "PATCH") {
    const id = Number(path.split("/")[2]);
    const room = store.rooms.find((r) => r.RoomID === id);
    if (room) {
      room.RoomStatus = body.status;
      saveStore(store);
    }
    return { ok: true };
  }

  if (path === "/reservations" && method === "GET") {
    return store.reservations.map((res) => {
      const g = store.guests.find((x) => x.GuestID === res.GuestID);
      const r = store.rooms.find((x) => x.RoomID === res.RoomID);
      return { ...res, GuestName: g ? `${g.FirstName} ${g.LastName}` : "Unknown", RoomNumber: r ? r.RoomNumber : "—" };
    });
  }
  if (path === "/reservations" && method === "POST") {
    const available = IntervalScheduler.getAvailableRooms(store.rooms, store.reservations, body.CheckInDate, body.CheckOutDate);
    if (!available.some((r) => Number(r.RoomID) === Number(body.RoomID))) {
      throw new Error("Room is not available for the selected dates.");
    }
    const created = { ReservationID: nextId(store.reservations, "ReservationID"), ...body, ReservationStatus: "Confirmed" };
    store.reservations.unshift(created);
    store.billing.unshift({ BillingID: nextId(store.billing, "BillingID"), ReservationID: created.ReservationID, PaymentStatus: "Pending", PaymentMethod: null, PaymentDate: null });
    saveStore(store);
    return created;
  }
  if (path.startsWith("/reservations/") && path.endsWith("/cancel") && method === "POST") {
    const id = Number(path.split("/")[2]);
    const res = store.reservations.find((r) => r.ReservationID === id);
    if (res) {
      res.ReservationStatus = "Cancelled";
      saveStore(store);
    }
    return { ok: true };
  }
  if (path.startsWith("/billing/reservations/")) {
    return calculateReservationBill(store, Number(path.split("/")[3]));
  }
  return store;
}
