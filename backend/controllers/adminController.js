
const mongoose = require("mongoose");
const User = require("../models/User");
const Salon = require("../models/Salon");
const Booking = require("../models/Booking");

// ==========================================
// ADMIN DASHBOARD OVERVIEW
// ==========================================
const getOverview = async (req, res) => {
    try {
        const [
            totalUsers,
            totalCustomers,
            totalOwners,
            totalSalons,
            activeSalons,
            totalBookings,
            pendingBookings,
            confirmedBookings,
            completedBookings
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ role: "customer" }),
            User.countDocuments({ role: "salon_owner" }),
            Salon.countDocuments(),
            Salon.countDocuments({ isActive: true }),
            Booking.countDocuments(),
            Booking.countDocuments({ status: "pending" }),
            Booking.countDocuments({ status: "confirmed" }),
            Booking.countDocuments({ status: "completed" })
        ]);

        return res.json({
            success: true,
            overview: {
                totalUsers,
                totalCustomers,
                totalOwners,
                totalSalons,
                activeSalons,
                totalBookings,
                pendingBookings,
                confirmedBookings,
                completedBookings
            }
        });

    } catch (error) {
        console.error("Admin overview error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load dashboard overview."
        });
    }
};


// ==========================================
// GET ALL USERS
// ==========================================
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("-password")
            .sort({ createdAt: -1 });

        return res.json({
            success: true,
            count: users.length,
            users
        });

    } catch (error) {
        console.error("Get users error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve users."
        });
    }
};


// ==========================================
// ACTIVATE / DEACTIVATE USER
// ==========================================
const updateUserStatus = async (req, res) => {
    try {
        const { isActive } = req.body;
        const userId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false."
            });
        }

        if (userId === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot deactivate your own admin account."
            });
        }

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        if (user.role === "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin accounts cannot be deactivated here."
            });
        }

        user.isActive = isActive;
        await user.save();

        return res.json({
            success: true,
            message: isActive
                ? "Account activated successfully."
                : "Account deactivated successfully.",
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive
            }
        });

    } catch (error) {
        console.error("Update user status error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update user status."
        });
    }
};


// ==========================================
// GET ALL SALONS
// ==========================================
const getAllSalons = async (req, res) => {
    try {
        const salons = await Salon.find()
            .populate("owner", "name email phone isActive")
            .sort({ createdAt: -1 });

        return res.json({
            success: true,
            count: salons.length,
            salons
        });

    } catch (error) {
        console.error("Get salons error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve salons."
        });
    }
};


// ==========================================
// ACTIVATE / DEACTIVATE SALON
// ==========================================
const updateSalonStatus = async (req, res) => {
    try {
        const { isActive } = req.body;
        const salonId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(salonId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid salon ID."
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false."
            });
        }

        const salon = await Salon.findById(salonId);

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "Salon not found."
            });
        }

        // Do not activate a salon that has not been approved.
        if (isActive && salon.approvalStatus !== "approved") {
            return res.status(400).json({
                success: false,
                message: "Approve the salon before activating it."
            });
        }

        salon.isActive = isActive;
        await salon.save();

        return res.json({
            success: true,
            message: isActive
                ? "Salon activated successfully."
                : "Salon deactivated successfully.",
            salon
        });

    } catch (error) {
        console.error("Update salon status error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update salon status."
        });
    }
};


// ==========================================
// GET ALL APPOINTMENTS
// ==========================================
const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find()
            .populate("customer", "name email phone")
            .populate("salon", "name city address phone")
            .sort({ createdAt: -1 });

        return res.json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        console.error("Get bookings error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve appointments."
        });
    }
};


// ==========================================
// ADMIN UPDATE APPOINTMENT STATUS
// ==========================================
const updateAdminBookingStatus = async (req, res) => {
    try {
        const bookingId = req.params.id;
        const { status } = req.body;

        const allowedStatuses = [
            "confirmed",
            "rejected",
            "cancelled",
            "completed"
        ];

        if (!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment status."
            });
        }

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found."
            });
        }

        // Allowed transitions:
        // pending -> confirmed, rejected, cancelled
        // confirmed -> completed, cancelled
        const allowedTransitions = {
            pending: ["confirmed", "rejected", "cancelled"],
            confirmed: ["completed", "cancelled"],
            rejected: [],
            cancelled: [],
            completed: []
        };

        if (!allowedTransitions[booking.status]?.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot change appointment from ${booking.status} to ${status}.`
            });
        }

        booking.status = status;
        await booking.save();

        return res.json({
            success: true,
            message: `Appointment ${status} successfully.`,
            booking
        });

    } catch (error) {
        console.error("Admin appointment update error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update appointment."
        });
    }
};


const getDashboardAnalytics = async (req, res) => {
    try {
        const now = new Date();

        // Start of the month, five months ago
        const startDate = new Date(
            now.getFullYear(),
            now.getMonth() - 5,
            1
        );

        // Monthly booking counts based on booking creation date
        const monthlyResults = await Booking.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    total: { $sum: 1 }
                }
            }
        ]);

        // Prepare all six months, including months with zero bookings
        const monthlyBookings = [];

        for (let i = 5; i >= 0; i--) {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - i,
                1
            );

            const year = date.getFullYear();
            const month = date.getMonth() + 1;

            const found = monthlyResults.find(item =>
                item._id.year === year &&
                item._id.month === month
            );

            monthlyBookings.push({
                month: date.toLocaleDateString("en-IN", {
                    month: "short",
                    year: "numeric"
                }),
                total: found ? found.total : 0
            });
        }

        // Booking status counts
        const statusResults = await Booking.aggregate([
            {
                $group: {
                    _id: "$status",
                    total: { $sum: 1 }
                }
            }
        ]);

        const statusNames = [
            "pending",
            "confirmed",
            "completed",
            "rejected",
            "cancelled"
        ];

        const bookingStatuses = statusNames.map(status => {
            const found = statusResults.find(
                item => item._id === status
            );

            return {
                status,
                total: found ? found.total : 0
            };
        });

        // Latest five bookings
        const recentBookings = await Booking.find()
            .populate("customer", "name email")
            .populate("salon", "name city")
            .sort({ createdAt: -1 })
            .limit(5)
            .lean();

        res.json({
            success: true,
            analytics: {
                monthlyBookings,
                bookingStatuses,
                recentBookings
            }
        });

    } catch (error) {
        console.error("Dashboard analytics error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load dashboard analytics"
        });
    }
};

// Get salons waiting for admin approval
const getPendingSalonApprovals = async (req, res) => {
    try {
        const salons = await Salon.find({
            approvalStatus: "pending"
        })
            .populate("owner", "name email phone")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: salons.length,
            salons
        });

    } catch (error) {
        console.error("Pending salon approvals error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve pending salon approvals"
        });
    }
};


// Approve or reject a salon registration
const updateSalonApprovalStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const { id } = req.params;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Approval status must be approved or rejected"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid salon ID"
            });
        }

        const salon = await Salon.findById(id);

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "Salon not found"
            });
        }

        if (salon.approvalStatus !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This salon has already been reviewed"
            });
        }

        salon.approvalStatus = status;

        // Only approved salons become visible to customers
        salon.isActive = status === "approved";

        await salon.save();

        res.json({
            success: true,
            message: status === "approved"
                ? "Salon approved successfully"
                : "Salon registration rejected successfully",
            salon
        });

    } catch (error) {
        console.error("Salon approval update error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update salon approval status"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================
module.exports = {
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
};
