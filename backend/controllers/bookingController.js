const Booking = require("../models/Booking");
const Salon = require("../models/Salon");

// CREATE CUSTOMER BOOKING
const createBooking = async (req, res) => {
    try {
        const {
            salonId,
            serviceIds,
            appointmentDate,
            startTime
        } = req.body;

        // Validate required fields
        if (!salonId || !Array.isArray(serviceIds) ||
            serviceIds.length === 0 || !appointmentDate || !startTime) {
            return res.status(400).json({
                success: false,
                message: "Please select a salon, services, date and time."
            });
        }

        // Validate appointment date format
if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
    return res.status(400).json({
        success: false,
        message: "Invalid appointment date."
    });
}

// Validate actual calendar date (timezone-safe)
const [year, month, day] = appointmentDate.split("-").map(Number);

const parsedDate = new Date(Date.UTC(year, month - 1, day));

if (
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
) {
    return res.status(400).json({
        success: false,
        message: "Invalid appointment date."
    });
}

// Reject past dates using server's local calendar date
const now = new Date();

const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
].join("-");

if (appointmentDate < today) {
    return res.status(400).json({
        success: false,
        message: "You cannot book an appointment in the past."
    });
}

// Validate appointment time (keep this)
if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    return res.status(400).json({
        success: false,
        message: "Invalid appointment time."
    });
}
        // Find active salon
        const salon = await Salon.findOne({
            _id: salonId,
            isActive: true
        });

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "Salon not found or unavailable."
            });
        }

        // Validate and retrieve selected services from the salon
        const uniqueServiceIds = [...new Set(serviceIds.map(String))];

        if (uniqueServiceIds.length !== serviceIds.length) {
            return res.status(400).json({
                success: false,
                message: "Duplicate services are not allowed."
            });
        }

        const selectedServices = uniqueServiceIds.map(id =>
            salon.services.id(id)
        );

        if (selectedServices.some(service => !service)) {
            return res.status(400).json({
                success: false,
                message: "One or more selected services are invalid."
            });
        }

        // Calculate booking amount and duration from database values
        const services = selectedServices.map(service => ({
            serviceId: service._id,
            name: service.name,
            price: service.price,
            duration: service.duration
        }));

        const totalPrice = services.reduce(
            (total, service) => total + service.price,
            0
        );

        const totalDuration = services.reduce(
            (total, service) => total + service.duration,
            0
        );

        // Calculate appointment ending time
        const [hours, minutes] = startTime.split(":").map(Number);

        const startMinutes = hours * 60 + minutes;
        const endMinutes = startMinutes + totalDuration;

        // Do not allow appointments extending beyond midnight
        if (endMinutes > 24 * 60) {
            return res.status(400).json({
                success: false,
                message: "The selected services extend beyond the day. Choose an earlier time."
            });
        }

        const endTime =
            `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:` +
            `${String(endMinutes % 60).padStart(2, "0")}`;

        // Check for overlapping pending or confirmed appointments
        const overlappingBooking = await Booking.findOne({
            salon: salon._id,
            appointmentDate,
            status: { $in: ["pending", "confirmed"] },
            startTime: { $lt: endTime },
            endTime: { $gt: startTime }
        });

        if (overlappingBooking) {
            return res.status(409).json({
                success: false,
                message: "This time slot is already booked. Please select another time."
            });
        }

        // Create booking
        const booking = await Booking.create({
            customer: req.user._id,
            salon: salon._id,
            services,
            appointmentDate,
            startTime,
            endTime,
            totalPrice,
            totalDuration,
            status: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Appointment booked successfully!",
            booking
        });

    } catch (error) {
        console.error("Create booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create booking."
        });
    }
};


// GET CUSTOMER BOOKINGS
const getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({
            customer: req.user._id
        })
            .populate("salon", "name address city phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error("Get bookings error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve bookings."
        });
    }
};


// CANCEL CUSTOMER BOOKING
const cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findOne({
            _id: req.params.id,
            customer: req.user._id
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found."
            });
        }

        if (!["pending", "confirmed"].includes(booking.status)) {
            return res.status(400).json({
                success: false,
                message: "This booking cannot be cancelled."
            });
        }

        booking.status = "cancelled";

        await booking.save();

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully.",
            booking
        });

    } catch (error) {
        console.error("Cancel booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to cancel booking."
        });
    }
};


module.exports = {
    createBooking,
    getMyBookings,
    cancelBooking
};