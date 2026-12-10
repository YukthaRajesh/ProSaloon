
require("dotenv").config({
    path: require("path").resolve(__dirname, "../../.env")
});

const mongoose = require("mongoose");
const readline = require("readline");

const User = require("../models/User");
const Salon = require("../models/Salon");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, answer => resolve(answer.trim()));
    });
}

async function assignSalon() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("\nConnected to MongoDB successfully.\n");

        const ownerEmail = await ask("Enter registered owner email: ");
        const salonName = await ask("Enter exact default salon name: ");

        if (!ownerEmail || !salonName) {
            throw new Error("Owner email and salon name are required.");
        }

        const owner = await User.findOne({
            email: ownerEmail.toLowerCase(),
            role: "salon_owner",
            isActive: true
        });

        if (!owner) {
            throw new Error(
                "Salon owner account not found. Register as a Salon Owner first."
            );
        }

        const salon = await Salon.findOne({
            name: {
                $regex: `^${salonName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                $options: "i"
            }
        });

        if (!salon) {
            throw new Error("Default salon not found. Check the exact salon name.");
        }

        if (salon.owner && salon.owner.toString() !== owner._id.toString()) {
            throw new Error(
                "This salon is already assigned to another owner."
            );
        }

        if (salon.owner && salon.owner.toString() === owner._id.toString()) {
            console.log("\nThis salon is already assigned to this owner.");
            return;
        }

        salon.owner = owner._id;
        await salon.save();

        console.log("\nSUCCESS!");
        console.log("Salon:", salon.name);
        console.log("Owner:", owner.name);
        console.log("Owner Email:", owner.email);
        console.log("\nThe default salon is now connected to this owner.");

    } catch (error) {
        console.error("\nERROR:", error.message);
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
}

assignSalon();
