
const express = require("express");
const router = express.Router();

const {
    getOverview,
    getAllUsers,
    getAllSalons,
    getAllBookings,
    updateUserStatus,
    updateSalonStatus,
    updateAdminBookingStatus,
    getDashboardAnalytics,
    getPendingSalonApprovals,
    updateSalonApprovalStatus
} = require("../controllers/adminController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// All admin routes require admin login
router.use(protect, authorize("admin"));

// Dashboard
router.get("/overview", getOverview);

// Users
router.get("/users", getAllUsers);
router.patch("/users/:id/status", updateUserStatus);

// Salons
router.get("/salons", getAllSalons);
router.patch("/salons/:id/status", updateSalonStatus);

// Appointments
router.get("/bookings", getAllBookings);
router.patch("/bookings/:id/status", updateAdminBookingStatus);
router.get("/analytics", getDashboardAnalytics);
router.get("/salons/pending-approval", getPendingSalonApprovals);

router.patch(
    "/salons/:id/approval",
    updateSalonApprovalStatus
);

module.exports = router;
