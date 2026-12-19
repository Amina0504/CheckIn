import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import crypto from "crypto";
import { getPool, sql } from "./db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || "checkin-hms-dev-secret-change-in-prod";
const COOKIE_NAME = "checkin_session";

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || true, credentials: true }));
app.use(express.json());
app.use("/api/", rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }));

// --- Crypto & Session Helpers ---
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = String(storedHash || "").split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(data).digest("base64url");
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  return Object.fromEntries(
    header.split(";").map((c) => c.trim().split("=")).filter(([k]) => k).map(([k, v]) => [k, decodeURIComponent(v || "")])
  );
}

function setSessionCookie(res, user) {
  const token = signToken({ id: user.UserID, username: user.Username, fullName: user.FullName, role: user.Role });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

// --- Health ---
app.get("/api/health", async (_req, res) => {
  try {
    const pool = await getPool();
    await pool.request().query("SELECT 1 AS ok");
    res.json({ status: "ok", database: "connected" });
  } catch (err) {
    res.status(503).json({ status: "degraded", message: err.message });
  }
});

// --- Real-Time SQL Authentication ---
app.post("/api/auth/signup", async (req, res, next) => {
  try {
    const { username, email, password, fullName, role } = req.body || {};
    if (!username || !email || !password || !fullName) {
      return res.status(400).json({ error: true, message: "Username, email, full name, and password are required." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: true, message: "Password must be at least 6 characters." });
    }
    const allowedRoles = ["Admin", "Manager", "Receptionist"];
    const safeRole = allowedRoles.includes(role) ? role : "Receptionist";
    const passwordHash = hashPassword(password);

    const pool = await getPool();
    const result = await pool.request()
      .input("Username", sql.NVarChar(50), username.trim())
      .input("Email", sql.NVarChar(100), email.trim())
      .input("PasswordHash", sql.NVarChar(255), passwordHash)
      .input("Role", sql.NVarChar(30), safeRole)
      .input("FullName", sql.NVarChar(100), fullName.trim())
      .query(`
        INSERT INTO Users (Username, Email, PasswordHash, Role, FullName)
        OUTPUT INSERTED.UserID, INSERTED.Username, INSERTED.Email, INSERTED.Role, INSERTED.FullName
        VALUES (@Username, @Email, @PasswordHash, @Role, @FullName)
      `);

    const user = result.recordset[0];
    setSessionCookie(res, user);
    res.status(201).json({
      user: { id: user.UserID, username: user.Username, email: user.Email, fullName: user.FullName, role: user.Role }
    });
  } catch (err) {
    next(err);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: true, message: "Username/email and password are required." });
    }
    const pool = await getPool();
    const result = await pool.request()
      .input("Identifier", sql.NVarChar(100), username.trim())
      .query("SELECT TOP 1 * FROM Users WHERE (Username = @Identifier OR Email = @Identifier) AND IsActive = 1");

    const user = result.recordset[0];
    if (!user || !verifyPassword(password, user.PasswordHash)) {
      return res.status(401).json({ error: true, message: "Invalid username or password." });
    }

    setSessionCookie(res, user);
    res.json({
      user: { id: user.UserID, username: user.Username, email: user.Email, fullName: user.FullName, role: user.Role }
    });
  } catch (err) {
    next(err);
  }
});

app.get("/api/auth/me", (req, res) => {
  const cookies = parseCookies(req);
  const user = verifyToken(cookies[COOKIE_NAME]);
  if (!user) return res.status(401).json({ error: true, message: "Not authenticated." });
  res.json({ user });
});

app.post("/api/auth/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ message: "Logged out" });
});

// --- Dashboard ---
app.get("/api/dashboard/summary", async (_req, res, next) => {
  try {
    const pool = await getPool();
    const rooms = await pool.request().query("SELECT RoomStatus, COUNT(*) AS cnt FROM Rooms GROUP BY RoomStatus");
    const pending = await pool.request().query("SELECT COUNT(*) AS cnt FROM Billing WHERE PaymentStatus IN ('Pending', 'Overdue')");
    res.json({ rooms: rooms.recordset, pendingPayments: pending.recordset[0]?.cnt || 0 });
  } catch (err) {
    next(err);
  }
});

// --- Guests ---
app.get("/api/guests", async (_req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().execute("GetAllGuests");
    res.json(result.recordset);
  } catch (err) {
    next(err);
  }
});

app.post("/api/guests", async (req, res, next) => {
  try {
    const { FirstName, LastName, CNIC, DateOfBirth, Gender, Nationality, Email, Address } = req.body;
    const pool = await getPool();
    const result = await pool.request()
      .input("FirstName", sql.NVarChar, FirstName)
      .input("LastName", sql.NVarChar, LastName)
      .input("CNIC", sql.NVarChar, CNIC)
      .input("DateOfBirth", sql.Date, DateOfBirth)
      .input("Gender", sql.NVarChar, Gender)
      .input("Nationality", sql.NVarChar, Nationality)
      .input("Email", sql.NVarChar, Email)
      .input("Address", sql.NVarChar, Address || "")
      .query(`INSERT INTO Guests (FirstName, LastName, CNIC, DateOfBirth, Gender, Nationality, Email, Address)
              OUTPUT INSERTED.*
              VALUES (@FirstName, @LastName, @CNIC, @DateOfBirth, @Gender, @Nationality, @Email, @Address)`);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    next(err);
  }
});

// --- Rooms ---
app.get("/api/rooms", async (_req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT r.RoomID, r.RoomNumber, r.RoomStatus, rt.RoomTypeID, rt.TypeName, rt.MaxOccupancy, rt.BasePrice
      FROM Rooms r JOIN RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
      ORDER BY r.RoomNumber
    `);
    res.json(result.recordset);
  } catch (err) {
    next(err);
  }
});

app.patch("/api/rooms/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    const pool = await getPool();
    await pool.request()
      .input("RoomID", sql.Int, req.params.id)
      .input("RoomStatus", sql.NVarChar, status)
      .execute("UpdateRoomStatus");
    res.json({ message: "Room status updated" });
  } catch (err) {
    next(err);
  }
});

// --- Reservations (Transactional + Maintenance/Occupancy/Billing) ---
app.get("/api/reservations", async (_req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT res.*, g.FirstName + ' ' + g.LastName AS GuestName, r.RoomNumber
      FROM Reservations res
      JOIN Guests g ON res.GuestID = g.GuestID
      JOIN Rooms r ON res.RoomID = r.RoomID
      ORDER BY res.ReservationID DESC
    `);
    res.json(result.recordset);
  } catch (err) {
    next(err);
  }
});

app.post("/api/reservations", async (req, res, next) => {
  const { GuestID, RoomID, CheckInDate, CheckOutDate, NumberOfGuests } = req.body;
  if (new Date(CheckOutDate) <= new Date(CheckInDate)) {
    return res.status(400).json({ error: true, message: "Check-out date must be after check-in date." });
  }
  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  try {
    await tx.begin();
    const roomCheck = await new sql.Request(tx)
      .input("RoomID", sql.Int, RoomID)
      .query(`SELECT r.RoomStatus, rt.MaxOccupancy FROM Rooms r JOIN RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID WHERE r.RoomID = @RoomID`);
    const room = roomCheck.recordset[0];
    if (!room) {
      await tx.rollback();
      return res.status(404).json({ error: true, message: "Selected room does not exist." });
    }
    if (room.RoomStatus === "Maintenance") {
      await tx.rollback();
      return res.status(400).json({ error: true, message: "Room is currently under maintenance." });
    }
    if (Number(NumberOfGuests) > room.MaxOccupancy) {
      await tx.rollback();
      return res.status(400).json({ error: true, message: `Guest count exceeds room maximum occupancy (${room.MaxOccupancy}).` });
    }

    const overlap = await new sql.Request(tx)
      .input("RoomID", sql.Int, RoomID)
      .input("CheckInDate", sql.Date, CheckInDate)
      .input("CheckOutDate", sql.Date, CheckOutDate)
      .query(`SELECT COUNT(*) AS cnt FROM Reservations
              WHERE RoomID = @RoomID AND ReservationStatus <> 'Cancelled'
              AND CheckInDate < @CheckOutDate AND CheckOutDate > @CheckInDate`);
    if (overlap.recordset[0].cnt > 0) {
      await tx.rollback();
      return res.status(409).json({ error: true, message: "Room is already booked for the selected dates." });
    }

    const inserted = await new sql.Request(tx)
      .input("GuestID", sql.Int, GuestID)
      .input("RoomID", sql.Int, RoomID)
      .input("CheckInDate", sql.Date, CheckInDate)
      .input("CheckOutDate", sql.Date, CheckOutDate)
      .input("NumberOfGuests", sql.Int, NumberOfGuests)
      .query(`INSERT INTO Reservations (GuestID, RoomID, CheckInDate, CheckOutDate, NumberOfGuests, ReservationStatus)
              OUTPUT INSERTED.*
              VALUES (@GuestID, @RoomID, @CheckInDate, @CheckOutDate, @NumberOfGuests, 'Confirmed')`);

    const reservation = inserted.recordset[0];
    await new sql.Request(tx)
      .input("ReservationID", sql.Int, reservation.ReservationID)
      .query(`INSERT INTO Billing (ReservationID, PaymentStatus) VALUES (@ReservationID, 'Pending')`);

    await tx.commit();
    res.status(201).json(reservation);
  } catch (err) {
    await tx.rollback().catch(() => {});
    next(err);
  }
});

app.post("/api/reservations/:id/cancel", async (req, res, next) => {
  try {
    const pool = await getPool();
    await pool.request().input("ReservationID", sql.Int, req.params.id).execute("CancelReservation");
    res.json({ message: "Reservation cancelled" });
  } catch (err) {
    next(err);
  }
});

// --- Billing ---
app.get("/api/billing/reservations/:id", async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().input("ReservationID", sql.Int, req.params.id).execute("calculateTotalBill");
    res.json(result.recordset[0] || {});
  } catch (err) {
    next(err);
  }
});

// --- Graceful SQL Error Mapper ---
app.use((err, _req, res, _next) => {
  console.error("[API Error]", err);
  const num = err.number || err.originalError?.info?.number;
  if (num === 2627 || num === 2601) {
    return res.status(409).json({ error: true, code: "DUPLICATE_ENTRY", message: "A record with that unique value (username, email, or CNIC) already exists." });
  }
  if (num === 547) {
    return res.status(400).json({ error: true, code: "CONSTRAINT_VIOLATION", message: "Invalid reference or constraint check failed." });
  }
  res.status(500).json({ error: true, code: "INTERNAL_ERROR", message: err.message || "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Checkin HMS API running on http://localhost:${PORT}`);
});
