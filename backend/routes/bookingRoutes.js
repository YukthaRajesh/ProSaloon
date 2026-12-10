const express = require("express");
const router = express.Router();

const {
    createBooking,
    getMyBookings,
    cancelBooking
} = require("../controllers/bookingController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// Only logged-in customers can use these routes
router.use(protect, authorize("customer"));

router.post("/", createBooking);
router.get("/my-bookings", getMyBookings);
router.patch("/:id/cancel", cancelBooking);

module.exports = router;