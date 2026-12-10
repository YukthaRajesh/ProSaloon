
const express = require("express");
const router = express.Router();

const {
    getSalons,
    getSalonById
} = require("../controllers/salonController");

router.get("/", getSalons);
router.get("/:id", getSalonById);

module.exports = router;
