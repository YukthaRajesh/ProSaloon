
require("dotenv").config({
    path: require("path").resolve(__dirname, "../../.env")
});

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const User = require("../models/User");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, answer => resolve(answer.trim()));
    });
}

async function createAdmin() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const name = await ask("Enter admin name: ");
        const email = await ask("Enter admin email: ");
        const phone = await ask("Enter 10-digit phone number: ");
        const password = await ask("Create admin password: ");

        if (!name || !email || !/^\d{10}$/.test(phone) || password.length < 8) {
            throw new Error("Invalid details. Check your inputs and password.");
        }

        const existing = await User.findOne({
            email: email.toLowerCase()
        });

        if (existing) {
            throw new Error("This email is already registered.");
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await User.create({
            name,
            email: email.toLowerCase(),
            phone,
            password: hashedPassword,
            role: "admin",
            isActive: true
        });

        console.log("\nAdmin account created successfully!");
        console.log("Email:", email);
        console.log("Use the password you entered to log in.");

    } catch (error) {
        console.log("\nERROR:", error.message);
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
}

createAdmin();
