
const bookingParams = new URLSearchParams(window.location.search);
const salonId = bookingParams.get("salonId");
const serviceIds = bookingParams.getAll("serviceId");

let bookingSalon = null;
let selectedServices = [];

function setMinimumDate() {
    const dateInput = document.getElementById("appointmentDate");
    const now = new Date();

    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");

    dateInput.min = today;
}

function getToken() {
    return sessionStorage.getItem("token");
}

function showBookingMessage(message, isError = false) {
    const element = document.getElementById("bookingMessage");
    element.textContent = message;
    element.style.color = isError ? "#c0392b" : "#228b55";
}

async function loadBookingDetails() {
    const salonInfo = document.getElementById("bookingSalonInfo");
    const servicesContainer = document.getElementById("bookingServices");
    const totalContainer = document.getElementById("bookingTotal");

    if (!salonId || serviceIds.length === 0) {
        salonInfo.textContent = "Salon or services were not selected.";
        servicesContainer.textContent = "";
        return;
    }

    try {
        const response = await fetch(
            `/api/salons/${encodeURIComponent(salonId)}`
        );

        const data = await response.json();

        if (!response.ok || !data.salon) {
            throw new Error(data.message || "Unable to load salon.");
        }

        bookingSalon = data.salon;

        selectedServices = (bookingSalon.services || []).filter(service =>
            serviceIds.includes(String(service._id))
        );

        if (selectedServices.length !== new Set(serviceIds).size) {
            throw new Error("One or more selected services are no longer available.");
        }

        salonInfo.innerHTML = `
            <h2>${escapeBookingHTML(bookingSalon.name)}</h2>
            <p>${escapeBookingHTML(bookingSalon.address)}, ${escapeBookingHTML(bookingSalon.city)}</p>
        `;

        servicesContainer.innerHTML = selectedServices.map(service => `
            <div class="booking-service-row">
                <span>${escapeBookingHTML(service.name)}</span>
                <strong>₹${Number(service.price).toLocaleString("en-IN")}</strong>
            </div>
        `).join("");

        const total = selectedServices.reduce(
            (sum, service) => sum + Number(service.price || 0), 0
        );

        totalContainer.textContent =
            `Total Amount: ₹${total.toLocaleString("en-IN")}`;

    } catch (error) {
        salonInfo.textContent = error.message;
        servicesContainer.textContent = "";
        document.getElementById("appointmentForm").style.display = "none";
    }
}

function escapeBookingHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

document.getElementById("appointmentForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!getToken()) {
        alert("Please log in as a customer to book an appointment.");
        window.location.href = "/pages/auth/login.html";
        return;
    }

    if (!bookingSalon || selectedServices.length === 0) {
        showBookingMessage("Please select a valid salon and services.", true);
        return;
    }

    const appointmentDate = document.getElementById("appointmentDate").value;
    const startTime = document.getElementById("startTime").value;
    const button = document.getElementById("confirmBookingBtn");

    if (!appointmentDate || !startTime) {
        showBookingMessage("Please select an appointment date and time.", true);
        return;
    }

    button.disabled = true;
    button.textContent = "Booking...";

    try {
        const response = await fetch("/api/bookings", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${getToken()}`
            },
            body: JSON.stringify({
                salonId: String(bookingSalon._id),
                serviceIds: selectedServices.map(service => String(service._id)),
                appointmentDate,
                startTime
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Booking failed. Please try again.");
        }

        showBookingMessage(
            "Your appointment has been booked successfully! Booking status: Pending."
        );

        button.textContent = "Booking Successful";

        
    } catch (error) {
        showBookingMessage(error.message, true);
        button.disabled = false;
        button.textContent = "Confirm Booking";
    }
});
setTimeout(() => {
    window.location.href = "/pages/customer/my-bookings.html";
}, 1800);

document.addEventListener("DOMContentLoaded", () => {
    setMinimumDate();
    loadBookingDetails();
});
