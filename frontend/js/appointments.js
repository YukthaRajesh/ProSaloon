
const API_URL = "/api/owner";
const appointmentsList = document.getElementById("appointmentsList");

let allAppointments = [];

function getToken() {
    return sessionStorage.getItem("token");
}

function escapeOwnerHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function showAppointmentToast(message) {
    const toast = document.getElementById("appointmentToast");
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => toast.classList.remove("show"), 3000);
}

function checkOwnerLogin() {
    const token = getToken();

    let user = null;

    try {
        user = JSON.parse(sessionStorage.getItem("user"));
    } catch (error) {
        user = null;
    }

    if (!token || !user || user.role !== "salon_owner") {
        window.location.href = "/pages/auth/login.html";
        return false;
    }

    document.getElementById("ownerName").textContent =
        user.name || "Salon Owner";

    return true;
}

function formatDate(date) {
    const parsed = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

async function loadAppointments() {
    appointmentsList.innerHTML =
        '<p class="appointments-loading">Loading appointments...</p>';

    try {
        const response = await fetch(`${API_URL}/appointments`, {
            headers: {
                "Authorization": `Bearer ${getToken()}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load appointments.");
        }

        allAppointments = data.bookings || [];

        updateStatistics();
        renderAppointments();

    } catch (error) {
        appointmentsList.innerHTML =
            `<p class="no-appointments">${escapeOwnerHTML(error.message)}</p>`;
    }
}

function updateStatistics() {
    document.getElementById("totalCount").textContent =
        allAppointments.length;

    document.getElementById("pendingCount").textContent =
        allAppointments.filter(b => b.status === "pending").length;

    document.getElementById("confirmedCount").textContent =
        allAppointments.filter(b => b.status === "confirmed").length;

    document.getElementById("completedCount").textContent =
        allAppointments.filter(b => b.status === "completed").length;
}

function renderAppointments() {
    const filter = document.getElementById("statusFilter").value;

    const filtered = filter === "all"
        ? allAppointments
        : allAppointments.filter(booking => booking.status === filter);

    if (filtered.length === 0) {
        appointmentsList.innerHTML = `
            <div class="no-appointments">
                <h3>No Appointments Found</h3>
                <p>Customer bookings will appear here.</p>
            </div>
        `;
        return;
    }

    appointmentsList.innerHTML = filtered.map(booking => {
        const customer = booking.customer || {};
        const status = String(booking.status || "pending").toLowerCase();

        let actions = "";

        if (status === "pending") {
            actions = `
                <button class="confirm-btn" data-id="${escapeOwnerHTML(booking._id)}" data-status="confirmed">
                    Confirm
                </button>
                <button class="reject-btn" data-id="${escapeOwnerHTML(booking._id)}" data-status="rejected">
                    Reject
                </button>
            `;
        } else if (status === "confirmed") {
            actions = `
                <button class="complete-btn" data-id="${escapeOwnerHTML(booking._id)}" data-status="completed">
                    Mark Completed
                </button>
            `;
        }

        return `
            <article class="appointment-card">

                <div class="appointment-card-header">
                    <div>
                        <h3>${escapeOwnerHTML(customer.name || "Customer")}</h3>
                        <p>Booking ID: ${escapeOwnerHTML(booking._id)}</p>
                    </div>

                    <span class="owner-status ${escapeOwnerHTML(status)}">
                        ${escapeOwnerHTML(status)}
                    </span>
                </div>

                <div class="appointment-customer">
                    <strong>Customer Details</strong>
                    <p>Email: ${escapeOwnerHTML(customer.email || "Not available")}</p>
                    <p>Phone: ${escapeOwnerHTML(customer.phone || "Not available")}</p>
                </div>

                <div class="owner-booking-services">
                    <h4>Selected Services</h4>

                    ${(booking.services || []).map(service => `
                        <div class="owner-booking-service">
                            <span>${escapeOwnerHTML(service.name)}</span>
                            <strong>₹${Number(service.price).toLocaleString("en-IN")}</strong>
                        </div>
                    `).join("")}
                </div>

                <div class="appointment-meta">
                    <div>
                        <span>Appointment Date</span>
                        <strong>${escapeOwnerHTML(formatDate(booking.appointmentDate))}</strong>
                    </div>

                    <div>
                        <span>Appointment Time</span>
                        <strong>${escapeOwnerHTML(booking.startTime)} - ${escapeOwnerHTML(booking.endTime)}</strong>
                    </div>

                    <div>
                        <span>Duration</span>
                        <strong>${Number(booking.totalDuration)} minutes</strong>
                    </div>
                </div>

                <div class="appointment-total">
                    Total: ₹${Number(booking.totalPrice).toLocaleString("en-IN")}
                </div>

                <div class="appointment-actions">
                    ${actions}
                </div>

            </article>
        `;
    }).join("");
}

async function updateBookingStatus(bookingId, status, button) {
    const confirmation = confirm(
        `Are you sure you want to mark this appointment as ${status}?`
    );

    if (!confirmation) return;

    button.disabled = true;

    try {
        const response = await fetch(
            `${API_URL}/appointments/${encodeURIComponent(bookingId)}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${getToken()}`
                },
                body: JSON.stringify({ status })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to update appointment.");
        }

        showAppointmentToast(data.message);
        await loadAppointments();

    } catch (error) {
        showAppointmentToast(error.message);
        button.disabled = false;
    }
}

appointmentsList.addEventListener("click", event => {
    const button = event.target.closest("[data-status][data-id]");

    if (!button) return;

    updateBookingStatus(
        button.dataset.id,
        button.dataset.status,
        button
    );
});

document.getElementById("statusFilter").addEventListener("change", renderAppointments);

document.getElementById("refreshBtn").addEventListener("click", loadAppointments);

document.getElementById("logoutBtn").addEventListener("click", event => {
    event.preventDefault();
    sessionStorage.clear();
    window.location.href = "/pages/auth/login.html";
});

document.addEventListener("DOMContentLoaded", () => {
    if (checkOwnerLogin()) {
        loadAppointments();
    }
});
