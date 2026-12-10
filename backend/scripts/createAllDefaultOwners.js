
require("dotenv").config({
    path: require("path").resolve(__dirname, "../../.env")
});

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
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

const defaultSalons = [
    {
        name: "The Royal Salon",
        email: "ranjitha@gmail.com",
        phone: "9000000001"
    },
    {
        name: "Style Studio",
        email: "moksha@gmail.com",
        phone: "9000000002"
    },
    {
        name: "Glow Beauty Lounge",
        email: "gauri@gmail.com",
        phone: "9000000003"
    },
    {
        name: "Elegance Unisex Salon",
        email: "vidisha@gmail.com",
        phone: "9000000004"
    },
    {
        name: "Blush Beauty Studio",
        email: "bhoomi@gmail.com",
        phone: "9000000005"
    },
    {
        name: "Urban Grooming Studio",
        email: "arun@gmail.com",
        phone: "9000000006"
    },
    {
        name: "The Beauty Atelier",
        email: "aryan@gmail.com",
        phone: "9000000007"
    },
    {
        name: "Serene Spa and Salon",
        email: "seeya@gmail.com",
        phone: "9000000008"
    }
];

async function createAllOwners() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("\nConnected to MongoDB.");
        console.log("Creating default salon owner accounts...\n");

        const password = await ask(
            "Create one password for all 8 demo owners (minimum 8 characters): "
        );

        if (password.length < 8) {
            throw new Error("Password must contain at least 8 characters.");
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        for (const item of defaultSalons) {
            console.log(`\nProcessing: ${item.name}`);

            const salon = await Salon.findOne({
                name: {
                    $regex: "^" + item.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$",
                    $options: "i"
                }
            });

            if (!salon) {
                console.log("SKIPPED: Default salon not found.");
                continue;
            }

            let owner = await User.findOne({
                email: item.email.toLowerCase()
            });

            if (owner && owner.role !== "salon_owner") {
                console.log("SKIPPED: Email already belongs to a non-owner account.");
                continue;
            }

            if (!owner) {
                owner = await User.create({
                    name: item.name + " Owner",
                    email: item.email,
                    phone: item.phone,
                    password: hashedPassword,
                    role: "salon_owner",
                    isActive: true
                });

                console.log("Owner account created.");
            } else {
                console.log("Existing owner account found; password unchanged.");
            }

            if (salon.owner &&
                salon.owner.toString() !== owner._id.toString()) {
                console.log("SKIPPED: Salon already belongs to another owner.");
                continue;
            }

            salon.owner = owner._id;
            await salon.save();

            console.log("Salon successfully assigned.");
            console.log("Login email:", item.email);
        }

        console.log("\n==================================");
        console.log("DEFAULT OWNER SETUP COMPLETED");
        console.log("==================================");
        console.log("Use the password you entered for newly created accounts.");
        console.log("Existing owner accounts keep their original passwords.");

    } catch (error) {
        console.error("\nERROR:", error.message);
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
}

createAllOwners();
