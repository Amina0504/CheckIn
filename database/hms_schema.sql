-- Checkin HMS - Microsoft SQL Server Schema (Optimized)
-- Database: HMS

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'HMS')
BEGIN
    CREATE DATABASE HMS;
END
GO
USE HMS;
GO

-- 1. Authentication Users
IF OBJECT_ID('Users', 'U') IS NULL
CREATE TABLE Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    Username NVARCHAR(50) NOT NULL UNIQUE,
    Email NVARCHAR(100) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    Role NVARCHAR(30) NOT NULL CHECK (Role IN ('Admin', 'Manager', 'Receptionist')) DEFAULT 'Receptionist',
    FullName NVARCHAR(100) NOT NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE()
);

-- 2. RoomTypes & Rooms
IF OBJECT_ID('RoomTypes', 'U') IS NULL
CREATE TABLE RoomTypes (
    RoomTypeID INT IDENTITY(1,1) PRIMARY KEY,
    TypeName NVARCHAR(50) NOT NULL UNIQUE,
    MaxOccupancy INT NOT NULL CHECK (MaxOccupancy > 0),
    BasePrice DECIMAL(10,2) NOT NULL CHECK (BasePrice >= 0),
    Description NVARCHAR(255)
);

IF OBJECT_ID('Rooms', 'U') IS NULL
CREATE TABLE Rooms (
    RoomID INT IDENTITY(1,1) PRIMARY KEY,
    RoomNumber NVARCHAR(10) NOT NULL UNIQUE,
    RoomTypeID INT NOT NULL FOREIGN KEY REFERENCES RoomTypes(RoomTypeID),
    RoomStatus NVARCHAR(20) NOT NULL CHECK (RoomStatus IN ('Available', 'Occupied', 'Maintenance')) DEFAULT 'Available'
);

-- 3. Guests & GuestContacts
IF OBJECT_ID('Guests', 'U') IS NULL
CREATE TABLE Guests (
    GuestID INT IDENTITY(1,1) PRIMARY KEY,
    FirstName NVARCHAR(50) NOT NULL,
    LastName NVARCHAR(50) NOT NULL,
    CNIC NVARCHAR(20) NOT NULL UNIQUE,
    DateOfBirth DATE NOT NULL,
    Gender NVARCHAR(10) NOT NULL CHECK (Gender IN ('Male', 'Female')),
    Nationality NVARCHAR(50) NOT NULL,
    Email NVARCHAR(100) NOT NULL UNIQUE,
    Address NVARCHAR(255)
);

IF OBJECT_ID('GuestContacts', 'U') IS NULL
CREATE TABLE GuestContacts (
    GuestID INT NOT NULL FOREIGN KEY REFERENCES Guests(GuestID) ON DELETE CASCADE,
    PhoneNumber NVARCHAR(20) NOT NULL UNIQUE,
    PRIMARY KEY (GuestID, PhoneNumber)
);

-- 4. Reservations
IF OBJECT_ID('Reservations', 'U') IS NULL
CREATE TABLE Reservations (
    ReservationID INT IDENTITY(1,1) PRIMARY KEY,
    GuestID INT NOT NULL FOREIGN KEY REFERENCES Guests(GuestID),
    RoomID INT NOT NULL FOREIGN KEY REFERENCES Rooms(RoomID),
    CheckInDate DATE NOT NULL,
    CheckOutDate DATE NOT NULL,
    NumberOfGuests INT NOT NULL CHECK (NumberOfGuests > 0),
    ReservationStatus NVARCHAR(20) NOT NULL CHECK (ReservationStatus IN ('Confirmed', 'Pending', 'Cancelled')) DEFAULT 'Pending',
    CONSTRAINT CHK_Dates CHECK (CheckOutDate > CheckInDate)
);

-- 5. Meals & MealOrders
IF OBJECT_ID('Meals', 'U') IS NULL
CREATE TABLE Meals (
    MealID INT IDENTITY(1,1) PRIMARY KEY,
    MealName NVARCHAR(100) NOT NULL,
    MealType NVARCHAR(20) NOT NULL CHECK (MealType IN ('Breakfast', 'Lunch', 'Dinner', 'Snack')),
    Price DECIMAL(10,2) NOT NULL CHECK (Price >= 0)
);

IF OBJECT_ID('MealOrders', 'U') IS NULL
CREATE TABLE MealOrders (
    MealOrderID INT IDENTITY(1,1) PRIMARY KEY,
    ReservationID INT NOT NULL FOREIGN KEY REFERENCES Reservations(ReservationID),
    MealID INT NOT NULL FOREIGN KEY REFERENCES Meals(MealID),
    Quantity INT NOT NULL CHECK (Quantity > 0),
    OrderDate DATETIME2 NOT NULL DEFAULT GETDATE()
);

-- 6. Services & ServiceUsage
IF OBJECT_ID('Services', 'U') IS NULL
CREATE TABLE Services (
    ServiceID INT IDENTITY(1,1) PRIMARY KEY,
    ServiceName NVARCHAR(100) NOT NULL,
    Description NVARCHAR(255),
    Price DECIMAL(10,2) NOT NULL CHECK (Price >= 0)
);

IF OBJECT_ID('ServiceUsage', 'U') IS NULL
CREATE TABLE ServiceUsage (
    ServiceUsageID INT IDENTITY(1,1) PRIMARY KEY,
    ReservationID INT NOT NULL FOREIGN KEY REFERENCES Reservations(ReservationID),
    ServiceID INT NOT NULL FOREIGN KEY REFERENCES Services(ServiceID),
    UsageDate DATETIME2 NOT NULL DEFAULT GETDATE()
);

-- 7. Billing
IF OBJECT_ID('Billing', 'U') IS NULL
CREATE TABLE Billing (
    BillingID INT IDENTITY(1,1) PRIMARY KEY,
    ReservationID INT NOT NULL UNIQUE FOREIGN KEY REFERENCES Reservations(ReservationID),
    PaymentStatus NVARCHAR(20) NOT NULL CHECK (PaymentStatus IN ('Paid', 'Pending', 'Overdue')) DEFAULT 'Pending',
    PaymentMethod NVARCHAR(30) CHECK (PaymentMethod IN ('Credit Card', 'Cash', 'Online Transfer')),
    PaymentDate DATETIME2 NULL
);

-- 8. Reviews
IF OBJECT_ID('Reviews', 'U') IS NULL
CREATE TABLE Reviews (
    ReviewID INT IDENTITY(1,1) PRIMARY KEY,
    GuestID INT NOT NULL FOREIGN KEY REFERENCES Guests(GuestID),
    ReservationID INT NOT NULL FOREIGN KEY REFERENCES Reservations(ReservationID),
    Rating INT NOT NULL CHECK (Rating BETWEEN 1 AND 5),
    Comment NVARCHAR(500),
    ReviewDate DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE)
);

-- 9. Staff, Departments, Positions, Managers
IF OBJECT_ID('Departments', 'U') IS NULL
CREATE TABLE Departments (
    DepartmentID INT IDENTITY(1,1) PRIMARY KEY,
    DepartmentName NVARCHAR(100) NOT NULL UNIQUE
);

IF OBJECT_ID('Positions', 'U') IS NULL
CREATE TABLE Positions (
    PositionID INT IDENTITY(1,1) PRIMARY KEY,
    Title NVARCHAR(100) NOT NULL UNIQUE
);

IF OBJECT_ID('Staff', 'U') IS NULL
CREATE TABLE Staff (
    StaffID INT IDENTITY(1,1) PRIMARY KEY,
    FirstName NVARCHAR(50) NOT NULL,
    LastName NVARCHAR(50) NOT NULL,
    Email NVARCHAR(100) NOT NULL UNIQUE,
    CNIC NVARCHAR(20) NOT NULL UNIQUE,
    HireDate DATE NOT NULL,
    DepartmentID INT NOT NULL FOREIGN KEY REFERENCES Departments(DepartmentID),
    PositionID INT NOT NULL FOREIGN KEY REFERENCES Positions(PositionID),
    SupervisorID INT NULL FOREIGN KEY REFERENCES Staff(StaffID)
);

IF OBJECT_ID('StaffContacts', 'U') IS NULL
CREATE TABLE StaffContacts (
    StaffID INT NOT NULL FOREIGN KEY REFERENCES Staff(StaffID) ON DELETE CASCADE,
    PhoneNumber NVARCHAR(20) NOT NULL UNIQUE,
    PRIMARY KEY (StaffID, PhoneNumber)
);

IF OBJECT_ID('Managers', 'U') IS NULL
CREATE TABLE Managers (
    ManagerID INT IDENTITY(1,1) PRIMARY KEY,
    StaffID INT NOT NULL UNIQUE FOREIGN KEY REFERENCES Staff(StaffID),
    DepartmentID INT NOT NULL UNIQUE FOREIGN KEY REFERENCES Departments(DepartmentID)
);
GO

-- Performance Indexes
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Reservations_Availability')
    CREATE INDEX IX_Reservations_Availability ON Reservations (RoomID, ReservationStatus, CheckInDate, CheckOutDate);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Billing_Status')
    CREATE INDEX IX_Billing_Status ON Billing (PaymentStatus, ReservationID);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Guests_Email')
    CREATE INDEX IX_Guests_Email ON Guests (Email);
GO

-- Optimized Views (LEFT JOIN aggregations instead of correlated subqueries)
CREATE OR ALTER VIEW AvailableRooms AS
SELECT r.RoomID, r.RoomNumber, rt.TypeName, rt.MaxOccupancy, rt.BasePrice, r.RoomStatus
FROM Rooms r
JOIN RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
WHERE r.RoomStatus = 'Available';
GO

CREATE OR ALTER VIEW TotalBill AS
SELECT 
    res.ReservationID,
    g.GuestID,
    g.FirstName + ' ' + g.LastName AS GuestName,
    DATEDIFF(DAY, res.CheckInDate, res.CheckOutDate) * rt.BasePrice AS RoomCharges,
    ISNULL(mc.MealCharges, 0) AS MealCharges,
    ISNULL(sc.ServiceCharges, 0) AS ServiceCharges,
    (DATEDIFF(DAY, res.CheckInDate, res.CheckOutDate) * rt.BasePrice) + ISNULL(mc.MealCharges, 0) + ISNULL(sc.ServiceCharges, 0) AS TotalAmount
FROM Reservations res
JOIN Guests g ON res.GuestID = g.GuestID
JOIN Rooms r ON res.RoomID = r.RoomID
JOIN RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
LEFT JOIN (
    SELECT mo.ReservationID, SUM(mo.Quantity * m.Price) AS MealCharges
    FROM MealOrders mo
    JOIN Meals m ON mo.MealID = m.MealID
    GROUP BY mo.ReservationID
) mc ON mc.ReservationID = res.ReservationID
LEFT JOIN (
    SELECT su.ReservationID, SUM(s.Price) AS ServiceCharges
    FROM ServiceUsage su
    JOIN Services s ON su.ServiceID = s.ServiceID
    GROUP BY su.ReservationID
) sc ON sc.ReservationID = res.ReservationID;
GO

CREATE OR ALTER VIEW GuestsWithPendingPayments AS
SELECT b.BillingID, b.ReservationID, tb.GuestName, tb.TotalAmount, b.PaymentStatus
FROM Billing b
JOIN TotalBill tb ON b.ReservationID = tb.ReservationID
WHERE b.PaymentStatus IN ('Pending', 'Overdue');
GO

-- Stored Procedures
CREATE OR ALTER PROCEDURE GetAllGuests
AS
BEGIN
    SET NOCOUNT ON;
    SELECT * FROM Guests ORDER BY GuestID DESC;
END;
GO

CREATE OR ALTER PROCEDURE GetStaffByDepartment @DepartmentID INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT s.*, d.DepartmentName, p.Title AS PositionTitle
    FROM Staff s
    JOIN Departments d ON s.DepartmentID = d.DepartmentID
    JOIN Positions p ON s.PositionID = p.PositionID
    WHERE s.DepartmentID = @DepartmentID;
END;
GO

CREATE OR ALTER PROCEDURE GetGuestHistory @GuestID INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT res.*, r.RoomNumber, rt.TypeName, tb.TotalAmount
    FROM Reservations res
    JOIN Rooms r ON res.RoomID = r.RoomID
    JOIN RoomTypes rt ON r.RoomTypeID = rt.RoomTypeID
    LEFT JOIN TotalBill tb ON res.ReservationID = tb.ReservationID
    WHERE res.GuestID = @GuestID
    ORDER BY res.CheckInDate DESC;
END;
GO

CREATE OR ALTER PROCEDURE UpdateRoomStatus @RoomID INT, @RoomStatus NVARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Rooms SET RoomStatus = @RoomStatus WHERE RoomID = @RoomID;
END;
GO

CREATE OR ALTER PROCEDURE calculateTotalBill @ReservationID INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT * FROM TotalBill WHERE ReservationID = @ReservationID;
END;
GO

CREATE OR ALTER PROCEDURE CancelReservation @ReservationID INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;
    DECLARE @RoomID INT;
    SELECT @RoomID = RoomID FROM Reservations WHERE ReservationID = @ReservationID;
    UPDATE Reservations SET ReservationStatus = 'Cancelled' WHERE ReservationID = @ReservationID;
    IF @RoomID IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM Reservations
        WHERE RoomID = @RoomID AND ReservationStatus <> 'Cancelled'
          AND CheckInDate <= CAST(GETDATE() AS DATE) AND CheckOutDate > CAST(GETDATE() AS DATE)
    )
    BEGIN
        UPDATE Rooms SET RoomStatus = 'Available' WHERE RoomID = @RoomID AND RoomStatus = 'Occupied';
    END
    COMMIT TRANSACTION;
END;
GO
