
const Salon = require("../models/Salon");
const Booking = require("../models/Booking");

// ==========================================
// GET OWNER'S SALON
// ==========================================
const getMySalon = async (req, res) => {
    try {
        const salon = await Salon.findOne({
            owner: req.user._id
        });

        return res.status(200).json({
            success: true,
            salon
        });

    } catch (error) {
        console.error("Get salon error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load salon."
        });
    }
};


// ==========================================
// REGISTER SALON
// New salons require admin approval
// ==========================================
const createMySalon = async (req, res) => {
    try {
        const {
            name,
            description,
            address,
            city,
            phone
        } = req.body;

        if (!name || !address || !city || !phone) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required salon details."
            });
        }

        const existingSalon = await Salon.findOne({
            owner: req.user._id
        });

        if (existingSalon) {
            return res.status(409).json({
                success: false,
                message: "You have already registered a salon."
            });
        }

        const salon = await Salon.create({
            name: name.trim(),
            description: description || "",
            address: address.trim(),
            city: city.trim(),
            phone: phone.trim(),
            owner: req.user._id,
            services: [],
            approvalStatus: "pending",
            isActive: false
        });

        return res.status(201).json({
            success: true,
            message: "Salon registration submitted successfully! Waiting for admin approval.",
            salon
        });

    } catch (error) {
        console.error("Create salon error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to register salon."
        });
    }
};


// ==========================================
// UPDATE SALON
// ==========================================
const updateMySalon = async (req, res) => {
    try {
        const salon = await Salon.findOne({
            owner: req.user._id
        });

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "Salon not found."
            });
        }

        const allowedFields = [
            "name",
            "description",
            "address",
            "city",
            "phone"
        ];

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                salon[field] = req.body[field];
            }
        });

        await salon.save();

        return res.status(200).json({
            success: true,
            message: "Salon updated successfully!",
            salon
        });

    } catch (error) {
        console.error("Update salon error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to update salon."
        });
    }
};


// ==========================================
// ADD SERVICE
// ==========================================
const addService = async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            duration
        } = req.body;

        if (!name || price === undefined || duration === undefined) {
            return res.status(400).json({
                success: false,
                message: "Please enter service name, price and duration."
            });
        }

        const numericPrice = Number(price);
        const numericDuration = Number(duration);

        if (
            !Number.isFinite(numericPrice) ||
            numericPrice < 0 ||
            !Number.isInteger(numericDuration) ||
            numericDuration <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid price and duration."
            });
        }

        const salon = await Salon.findOne({
            owner: req.user._id
        });

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "Please register your salon first."
            });
        }

        salon.services.push({
            name: name.trim(),
            description: description || "",
            price: numericPrice,
            duration: numericDuration
        });

        await salon.save();

        return res.status(201).json({
            success: true,
            message: "Service added successfully!",
            salon
        });

    } catch (error) {
        console.error("Add service error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to add service."
        });
    }
};


// ==========================================
// UPDATE SERVICE
// ==========================================
const updateService = async (req, res) => {
    try {
        const salon = await Salon.findOne({
            owner: req.user._id
        });

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "Salon not found."
            });
        }

        const service = salon.services.id(req.params.serviceId);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found."
            });
        }

        const {
            name,
            description,
            price,
            duration
        } = req.body;

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Service name cannot be empty."
                });
            }

            service.name = name.trim();
        }

        if (description !== undefined) {
            service.description = description;
        }

        if (price !== undefined) {
            const numericPrice = Number(price);

            if (!Number.isFinite(numericPrice) || numericPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a valid price."
                });
            }

            service.price = numericPrice;
        }

        if (duration !== undefined) {
            const numericDuration = Number(duration);

            if (
                !Number.isInteger(numericDuration) ||
                numericDuration <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a valid duration."
                });
            }

            service.duration = numericDuration;
        }

        await salon.save();

        return res.status(200).json({
            success: true,
            message: "Service updated successfully!",
            salon
        });

    } catch (error) {
        console.error("Update service error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to update service."
        });
    }
};


// ==========================================
// DELETE SERVICE
// ==========================================
const deleteService = async (req, res) => {
    try {
        const salon = await Salon.findOne({
            owner: req.user._id
        });

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "Salon not found."
            });
        }

        const service = salon.services.id(req.params.serviceId);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found."
            });
        }

        service.deleteOne();

        await salon.save();

        return res.status(200).json({
            success: true,
            message: "Service deleted successfully!",
            salon
        });

    } catch (error) {
        console.error("Delete service error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to delete service."
        });
    }
};


// ==========================================
// GET OWNER'S APPOINTMENTS
// ==========================================
const getOwnerBookings = async (req, res) => {
    try {
        const salon = await Salon.findOne({
            owner: req.user._id
        });

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "You have not registered a salon yet."
            });
        }

        const bookings = await Booking.find({
            salon: salon._id
        })
            .populate("customer", "name email phone")
            .sort({
                appointmentDate: -1,
                startTime: -1
            });

        return res.status(200).json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error("Get owner bookings error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve appointments."
        });
    }
};


// ==========================================
// UPDATE APPOINTMENT STATUS
// Owner can confirm, reject or complete
// ==========================================
const updateOwnerBookingStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "confirmed",
            "rejected",
            "completed"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking status."
            });
        }

        const salon = await Salon.findOne({
            owner: req.user._id
        });

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "Salon not found."
            });
        }

        const booking = await Booking.findOne({
            _id: req.params.bookingId,
            salon: salon._id
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found."
            });
        }

        if (status === "confirmed" || status === "rejected") {
            if (booking.status !== "pending") {
                return res.status(400).json({
                    success: false,
                    message: "Only pending appointments can be confirmed or rejected."
                });
            }
        }

        if (
            status === "completed" &&
            booking.status !== "confirmed"
        ) {
            return res.status(400).json({
                success: false,
                message: "Only confirmed appointments can be completed."
            });
        }

        booking.status = status;

        await booking.save();

        return res.status(200).json({
            success: true,
            message: `Appointment ${status} successfully.`,
            booking
        });

    } catch (error) {
        console.error("Update booking status error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update appointment."
        });
    }
};


// ==========================================
// EXPORT ALL FUNCTIONS
// ==========================================
module.exports = {
    getMySalon,
    createMySalon,
    updateMySalon,
    addService,
    updateService,
    deleteService,
    getOwnerBookings,
    updateOwnerBookingStatus
};
