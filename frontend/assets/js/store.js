import { daysBetween } from "./utils.js";

const STORAGE_KEY = "checkin_hms_store_v1";

const DEFAULT_DATA = {
  roomTypes: [
    { RoomTypeID: 1, TypeName: "Standard Queen", MaxOccupancy: 2, BasePrice: 120, Description: "Cozy queen room with garden view" },
    { RoomTypeID: 2, TypeName: "Deluxe King", MaxOccupancy: 3, BasePrice: 185, Description: "Spacious king suite with workspace" },
    { RoomTypeID: 3, TypeName: "Executive Suite", MaxOccupancy: 4, BasePrice: 290, Description: "Corner suite with lounge and balcony" },
    { RoomTypeID: 4, TypeName: "Family Villa", MaxOccupancy: 6, BasePrice: 410, Description: "Two-bedroom villa for families" }
  ],
  rooms: [
    { RoomID: 1, RoomNumber: "101", RoomTypeID: 1, RoomStatus: "Available" },
    { RoomID: 2, RoomNumber: "102", RoomTypeID: 1, RoomStatus: "Occupied" },
    { RoomID: 3, RoomNumber: "103", RoomTypeID: 2, RoomStatus: "Available" },
    { RoomID: 4, RoomNumber: "201", RoomTypeID: 2, RoomStatus: "Occupied" },
    { RoomID: 5, RoomNumber: "202", RoomTypeID: 3, RoomStatus: "Maintenance" },
    { RoomID: 6, RoomNumber: "301", RoomTypeID: 4, RoomStatus: "Available" }
  ],
  guests: [
    { GuestID: 1, FirstName: "Amina", LastName: "Tariq", CNIC: "35202-1234567-1", DateOfBirth: "1992-05-14", Gender: "Female", Nationality: "Pakistani", Email: "amina.tariq@example.com", Address: "Lahore, PK", Phones: ["+92 300 1112233"] },
    { GuestID: 2, FirstName: "Liam", LastName: "Mercer", CNIC: "42101-9876543-3", DateOfBirth: "1988-11-02", Gender: "Male", Nationality: "British", Email: "liam.mercer@example.com", Address: "London, UK", Phones: ["+44 7700 900123"] },
    { GuestID: 3, FirstName: "Zainab", LastName: "Khan", CNIC: "61101-5554443-2", DateOfBirth: "1995-08-21", Gender: "Female", Nationality: "Pakistani", Email: "zainab.k@example.com", Address: "Islamabad, PK", Phones: ["+92 321 4445566", "+92 51 2223344"] }
  ],
  reservations: [
    { ReservationID: 1, GuestID: 1, RoomID: 2, CheckInDate: "2026-12-16", CheckOutDate: "2026-12-19", NumberOfGuests: 2, ReservationStatus: "Confirmed" },
    { ReservationID: 2, GuestID: 2, RoomID: 4, CheckInDate: "2026-12-17", CheckOutDate: "2026-12-21", NumberOfGuests: 2, ReservationStatus: "Confirmed" },
    { ReservationID: 3, GuestID: 3, RoomID: 1, CheckInDate: "2026-12-20", CheckOutDate: "2026-12-23", NumberOfGuests: 1, ReservationStatus: "Pending" }
  ],
  meals: [
    { MealID: 1, MealName: "Continental Breakfast", MealType: "Breakfast", Price: 18 },
    { MealID: 2, MealName: "Grilled Salmon Platter", MealType: "Dinner", Price: 34 },
    { MealID: 3, MealName: "Club Sandwich", MealType: "Lunch", Price: 16 },
    { MealID: 4, MealName: "Artisan Pastry & Coffee", MealType: "Snack", Price: 12 }
  ],
  mealOrders: [
    { MealOrderID: 1, ReservationID: 1, MealID: 1, Quantity: 2, OrderDate: "2026-12-17T08:30:00" },
    { MealOrderID: 2, ReservationID: 2, MealID: 2, Quantity: 1, OrderDate: "2026-12-17T19:15:00" }
  ],
  services: [
    { ServiceID: 1, ServiceName: "Airport Pickup", Description: "Private sedan transfer", Price: 45 },
    { ServiceID: 2, ServiceName: "Spa & Wellness", Description: "60-minute massage session", Price: 85 },
    { ServiceID: 3, ServiceName: "Express Laundry", Description: "Same-day wash & press", Price: 25 },
    { ServiceID: 4, ServiceName: "High-Speed WiFi", Description: "Dedicated business tier", Price: 10 }
  ],
  serviceUsage: [
    { ServiceUsageID: 1, ReservationID: 1, ServiceID: 1, UsageDate: "2026-12-16T14:00:00" },
    { ServiceUsageID: 2, ReservationID: 2, ServiceID: 2, UsageDate: "2026-12-17T16:00:00" }
  ],
  billing: [
    { BillingID: 1, ReservationID: 1, PaymentStatus: "Paid", PaymentMethod: "Credit Card", PaymentDate: "2026-12-16" },
    { BillingID: 2, ReservationID: 2, PaymentStatus: "Pending", PaymentMethod: null, PaymentDate: null },
    { BillingID: 3, ReservationID: 3, PaymentStatus: "Overdue", PaymentMethod: null, PaymentDate: null }
  ],
  reviews: [
    { ReviewID: 1, GuestID: 1, ReservationID: 1, Rating: 5, Comment: "Warm hospitality, spotless room, and fast check-in.", ReviewDate: "2026-12-17" },
    { ReviewID: 2, GuestID: 2, ReservationID: 2, Rating: 4, Comment: "Great breakfast and quiet workspace.", ReviewDate: "2026-12-17" }
  ],
  departments: [
    { DepartmentID: 1, DepartmentName: "Front Office" },
    { DepartmentID: 2, DepartmentName: "Housekeeping" },
    { DepartmentID: 3, DepartmentName: "Food & Beverage" }
  ],
  positions: [
    { PositionID: 1, Title: "Hotel Manager" },
    { PositionID: 2, Title: "Front Desk Receptionist" },
    { PositionID: 3, Title: "Housekeeping Lead" }
  ],
  staff: [
    { StaffID: 1, FirstName: "Tariq", LastName: "Mahmood", Email: "tariq.m@checkin.hms", CNIC: "35201-1112223-1", HireDate: "2022-03-01", DepartmentID: 1, PositionID: 1, SupervisorID: null, Phones: ["+92 300 5550001"] },
    { StaffID: 2, FirstName: "Sara", LastName: "Ahmed", Email: "sara.a@checkin.hms", CNIC: "35201-2223334-2", HireDate: "2023-07-15", DepartmentID: 1, PositionID: 2, SupervisorID: 1, Phones: ["+92 300 5550002"] },
    { StaffID: 3, FirstName: "Bilal", LastName: "Raza", Email: "bilal.r@checkin.hms", CNIC: "35201-3334445-3", HireDate: "2024-01-10", DepartmentID: 2, PositionID: 3, SupervisorID: 1, Phones: ["+92 300 5550003"] }
  ],
  managers: [
    { ManagerID: 1, StaffID: 1, DepartmentID: 1 }
  ]
};

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
      return structuredClone(DEFAULT_DATA);
    }
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

export function saveStore(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function nextId(list, key) {
  return list.reduce((max, item) => Math.max(max, Number(item[key] || 0)), 0) + 1;
}

export function calculateReservationBill(store, reservationId) {
  const res = store.reservations.find((r) => Number(r.ReservationID) === Number(reservationId));
  if (!res) return { roomCharges: 0, mealCharges: 0, serviceCharges: 0, total: 0, nights: 0 };
  const room = store.rooms.find((r) => Number(r.RoomID) === Number(res.RoomID));
  const rt = store.roomTypes.find((t) => Number(t.RoomTypeID) === Number(room?.RoomTypeID));
  const nights = daysBetween(res.CheckInDate, res.CheckOutDate);
  const roomCharges = nights * Number(rt?.BasePrice || 0);

  const mealCharges = store.mealOrders
    .filter((mo) => Number(mo.ReservationID) === Number(reservationId))
    .reduce((sum, mo) => {
      const m = store.meals.find((x) => Number(x.MealID) === Number(mo.MealID));
      return sum + Number(mo.Quantity) * Number(m?.Price || 0);
    }, 0);

  const serviceCharges = store.serviceUsage
    .filter((su) => Number(su.ReservationID) === Number(reservationId))
    .reduce((sum, su) => {
      const s = store.services.find((x) => Number(x.ServiceID) === Number(su.ServiceID));
      return sum + Number(s?.Price || 0);
    }, 0);

  return {
    nights,
    roomCharges,
    mealCharges,
    serviceCharges,
    total: roomCharges + mealCharges + serviceCharges
  };
}
