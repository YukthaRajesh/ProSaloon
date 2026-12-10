const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        salon: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Salon",
            required: true
        },

        services: [
            {
                serviceId: {
                    type: mongoose.Schema.Types.ObjectId,
                    required: true
                },

                name: {
                    type: String,
                    required: true
                },

                price: {
                    type: Number,
                    required: true,
                    min: 0
                },

                duration: {
                    type: Number,
                    required: true,
                    min: 1
                }
            }
        ],

        appointmentDate: {
            type: String,
            required: true
        },

        startTime: {
            type: String,
            required: true
        },

        endTime: {
            type: String,
            required: true
        },

        totalPrice: {
            type: Number,
            required: true,
            min: 0
        },

        totalDuration: {
            type: Number,
            required: true,
            min: 1
        },

        status: {
            type: String,
            enum: [
                "pending",
                "confirmed",
                "rejected",
                "completed",
                "cancelled"
            ],
            default: "pending"
        }
    },
    {
        timestamps: true
    }
);

bookingSchema.index({
    salon: 1,
    appointmentDate: 1,
    status: 1
});

bookingSchema.index({
    customer: 1,
    createdAt: -1
});

module.exports = mongoose.model("Booking", bookingSchema);