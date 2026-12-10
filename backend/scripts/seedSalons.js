
const dotenv = require("dotenv");
const path = require("path");
const mongoose = require("mongoose");
const Salon = require("../models/Salon");

dotenv.config({
    path: path.resolve(__dirname, "../../.env")
});

const salons = [
    {
        name: "The Royal Salon",
        description: "Luxury hair styling, skincare and beauty treatments.",
        address: "100 Feet Road, Indiranagar",
        city: "Bengaluru",
        phone: "9876543210",
        services: [
            { name: "Haircut", description: "Professional haircut and styling.", price: 400, duration: 30 },
            { name: "Hair Spa", description: "Deep conditioning and hair nourishment.", price: 1200, duration: 60 },
            { name: "Premium Facial", description: "Complete facial and skin treatment.", price: 1500, duration: 60 },
            { name: "Manicure", description: "Nail shaping and hand care.", price: 600, duration: 40 },
            { name: "Pedicure", description: "Relaxing foot care treatment.", price: 700, duration: 45 }
        ]
    },
    {
        name: "Style Studio",
        description: "Contemporary styling and grooming services.",
        address: "ITPL Main Road, Whitefield",
        city: "Bengaluru",
        phone: "9876543211",
        services: [
            { name: "Haircut", description: "Modern haircut and styling.", price: 350, duration: 30 },
            { name: "Hair Colouring", description: "Professional hair colouring.", price: 1800, duration: 90 },
            { name: "Beard Styling", description: "Beard trimming and grooming.", price: 250, duration: 20 },
            { name: "Manicure", description: "Complete nail care.", price: 500, duration: 40 }
        ]
    },
    {
        name: "Glow Beauty Lounge",
        description: "A relaxing destination for skincare and beauty.",
        address: "5th Block, Koramangala",
        city: "Bengaluru",
        phone: "9876543212",
        services: [
            { name: "Cleanup", description: "Refreshing skin cleanup.", price: 600, duration: 40 },
            { name: "Gold Facial", description: "Luxury gold facial treatment.", price: 1400, duration: 60 },
            { name: "Threading", description: "Eyebrow and facial threading.", price: 100, duration: 15 },
            { name: "Waxing", description: "Professional waxing service.", price: 800, duration: 45 }
        ]
    },
    {
        name: "Elegance Unisex Salon",
        description: "Complete beauty and grooming services for everyone.",
        address: "Jayanagar 4th Block",
        city: "Bengaluru",
        phone: "9876543213",
        services: [
            { name: "Classic Haircut", description: "Classic professional haircut.", price: 300, duration: 30 },
            { name: "Hair Smoothening", description: "Professional smoothening treatment.", price: 3500, duration: 150 },
            { name: "Hair Spa", description: "Nourishing hair spa.", price: 1000, duration: 60 },
            { name: "Facial", description: "Deep cleansing facial.", price: 900, duration: 50 }
        ]
    },
    {
        name: "Blush Beauty Studio",
        description: "Specialist beauty, makeup and skincare studio.",
        address: "HSR Layout Sector 2",
        city: "Bengaluru",
        phone: "9876543214",
        services: [
            { name: "Party Makeup", description: "Professional party makeup.", price: 2500, duration: 90 },
            { name: "Bridal Makeup", description: "Complete bridal makeup service.", price: 8000, duration: 180 },
            { name: "Facial", description: "Personalised facial treatment.", price: 1200, duration: 60 },
            { name: "Hair Styling", description: "Professional hair styling.", price: 700, duration: 45 }
        ]
    },
    {
        name: "Urban Grooming Studio",
        description: "Modern men's grooming and hair styling.",
        address: "New BEL Road, RMV Extension",
        city: "Bengaluru",
        phone: "9876543215",
        services: [
            { name: "Men's Haircut", description: "Precision haircut.", price: 350, duration: 30 },
            { name: "Beard Trim", description: "Professional beard trimming.", price: 200, duration: 20 },
            { name: "Hair Colour", description: "Professional hair colouring.", price: 1200, duration: 60 },
            { name: "Head Massage", description: "Relaxing head massage.", price: 400, duration: 30 }
        ]
    },
    {
        name: "The Beauty Atelier",
        description: "Premium beauty services and personalised treatments.",
        address: "Church Street, MG Road",
        city: "Bengaluru",
        phone: "9876543216",
        services: [
            { name: "Luxury Facial", description: "Premium skincare treatment.", price: 2000, duration: 75 },
            { name: "Hair Styling", description: "Professional styling session.", price: 900, duration: 45 },
            { name: "Manicure", description: "Luxury manicure.", price: 800, duration: 45 },
            { name: "Pedicure", description: "Luxury pedicure.", price: 950, duration: 50 }
        ]
    },
    {
        name: "Serene Spa and Salon",
        description: "A peaceful space for beauty, relaxation and wellness.",
        address: "Sarjapur Road, Bellandur",
        city: "Bengaluru",
        phone: "9876543217",
        services: [
            { name: "Relaxing Massage", description: "Relaxation massage session.", price: 1800, duration: 60 },
            { name: "Hair Spa", description: "Deep hair conditioning.", price: 1100, duration: 60 },
            { name: "Skin Cleanup", description: "Refreshing skin treatment.", price: 650, duration: 40 },
            { name: "Pedicure", description: "Complete foot care.", price: 750, duration: 45 }
        ]
    }
];

async function seedSalons() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        for (const salon of salons) {
            await Salon.findOneAndUpdate(
                { name: salon.name },
                { $set: salon },
                { upsert: true, new: true, runValidators: true }
            );
        }

        console.log("Salon records added or updated successfully!");
        console.log(`Processed ${salons.length} demonstration salons.`);

    } catch (error) {
        console.error("Seeding error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

seedSalons();
