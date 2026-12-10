
const Salon = require("../models/Salon");

const getSalons = async (req, res) => {
    try {
        const { search, city } = req.query;

        const filter = {
    isActive: true,
    approvalStatus: "approved"
};

        if (search) {
            filter.name = { $regex: search, $options: "i" };
        }

        if (city) {
            filter.city = { $regex: city, $options: "i" };
        }

        const salons = await Salon.find(filter).sort({ createdAt: -1 });

        res.json({
            success: true,
            count: salons.length,
            salons
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve salons"
        });
    }
};

const getSalonById = async (req, res) => {
    try {
        const salon = await Salon.findOne({
    _id: req.params.id,
    isActive: true,
    approvalStatus: "approved"
});

        if (!salon) {
            return res.status(404).json({
                success: false,
                message: "Salon not found"
            });
        }

        res.json({ success: true, salon });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve salon"
        });
    }
};

module.exports = { getSalons, getSalonById };
