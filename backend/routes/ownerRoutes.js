
const express = require("express");
const router = express.Router();

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    getMySalon,
    createMySalon,
    updateMySalon,
    addService,
    updateService,
    deleteService,
    getOwnerBookings,
    updateOwnerBookingStatus
} = require("../controllers/ownerController");

router.use(protect, authorize("salon_owner"));

router.get("/salon", getMySalon);
router.post("/salon", createMySalon);
router.put("/salon", updateMySalon);

router.post("/services", addService);
router.put("/services/:serviceId", updateService);
router.delete("/services/:serviceId", deleteService);

// Appointment management
router.get("/appointments", getOwnerBookings);
router.patch(
    "/appointments/:bookingId/status",
    updateOwnerBookingStatus
);

module.exports = router;
