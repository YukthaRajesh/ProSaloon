
const API_URL = "/api/owner";

const token = sessionStorage.getItem("token");

let allAppointments = [];

const appointmentsList = document.getElementById("appointmentsList");
const statusFilter = document.getElementById("statusFilter");


// SECURITY AND LOGIN CHECK

let loggedInUser = null;

try {
    loggedInUser = JSON.parse(sessionStorage.getItem("user"));
} catch (error) {
    loggedInUser = null;
}

if (!token || !loggedInUser || loggedInUser.role !== "salon_owner") {
    window.location.href = "/pages/auth/login.html";
}


// DISPLAY OWNER NAME

if (loggedInUser) {
    document.getElementById("ownerName").textContent =
        loggedInUser.name || "Salon Owner";
}


// HTML ESCAPE

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// TOAST MESSAGE

let toastTimer;

function showToast(message, type = "success") {
    const toast = document.getElementById("appointmentToast");

    document.getElementById("toastTitle").textContent =
        type === "success" ? "Success" : "Something went wrong";

    document.getElementById("toastMessage").textContent = message;

    document.getElementById("toastIcon").textContent =
        type === "success" ? "✓" : "!";

    toast.classList.toggle("error", type === "error");
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}


// FORMAT DATE

function formatDate(dateString) {
    if (!dateString) return "Not available";

    const parts = dateString.split("-");

    if (parts.length !== 3) return escapeHTML(dateString);

    const date = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    );

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}


// FORMAT TIME

function formatTime(time) {
    if (!time) return "Not available";

    const [hours, minutes] = time.split(":").map(Number);

    if (!Number.isInteger(hours) || !Number.isInteger(minutes)) {
        return escapeHTML(time);
    }

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}


// FORMAT STATUS

function getStatusClass(status) {
    const validStatuses = [
        "pending",
        "confirmed",
        "rejected",
        "completed",
        "cancelled"
    ];

    return validStatuses.includes(status) ? status : "pending";
}


// LOAD APPOINTMENTS

async function loadAppointments() {
    appointmentsList.innerHTML = `
        <div class="loading-state">
            <div class="loader"></div>
            <p>Loading your appointments...</p>
        </div>
    `;

    try {
        const response = await fetch(`${API_URL}/appointments`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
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
        appointmentsList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">!</div>
                <h3>Unable to load appointments</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

        showToast(error.message, "error");
    }
}


// UPDATE STATISTICS

function updateStatistics() {
    document.getElementById("totalCount").textContent =
        allAppointments.length;

    document.getElementById("pendingCount").textContent =
        allAppointments.filter(item => item.status === "pending").length;

    document.getElementById("confirmedCount").textContent =
        allAppointments.filter(item => item.status === "confirmed").length;

    document.getElementById("completedCount").textContent =
        allAppointments.filter(item => item.status === "completed").length;
}


// RENDER APPOINTMENTS

function renderAppointments() {
    const selectedStatus = statusFilter.value;

    const filteredAppointments = selectedStatus === "all"
        ? allAppointments
        : allAppointments.filter(item => item.status === selectedStatus);

    if (filteredAppointments.length === 0) {
        appointmentsList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">▤</div>
                <h3>No appointments found</h3>
                <p>
                    ${selectedStatus === "all"
                        ? "Customer bookings will appear here when someone books your salon."
                        : `There are no ${escapeHTML(selectedStatus)} appointments.`}
                </p>
            </div>
        `;
        return;
    }

    appointmentsList.innerHTML = filteredAppointments.map(booking => {
        const customer = booking.customer || {};
        const services = booking.services || [];
        const status = getStatusClass(booking.status);

        const serviceNames = services.map(service => `
            <span class="service-chip">
                ${escapeHTML(service.name)}
            </span>
        `).join("");

        let actionButtons = "";

        if (status === "pending") {
            actionButtons = `
                <button
                    class="action-btn confirm-btn"
                    data-id="${escapeHTML(booking._id)}"
                    data-status="confirmed">
                    ✓ Confirm
                </button>

                <button
                    class="action-btn reject-btn"
                    data-id="${escapeHTML(booking._id)}"
                    data-status="rejected">
                    ✕ Reject
                </button>
            `;
        }

        if (status === "confirmed") {
            actionButtons = `
                <button
                    class="action-btn complete-btn"
                    data-id="${escapeHTML(booking._id)}"
                    data-status="completed">
                    ★ Mark Completed
                </button>
            `;
        }

        return `
            <article class="appointment-card">

                <div class="appointment-top">

                    <div>
                        <p class="booking-reference">
                            BOOKING #${escapeHTML(String(booking._id || "").slice(-8).toUpperCase())}
                        </p>

                        <h3 class="customer-name">
                            ${escapeHTML(customer.name || "Customer")}
                        </h3>

                        <p class="customer-contact">
                            ${escapeHTML(customer.email || "Email unavailable")}
                            ${customer.phone
                                ? " · " + escapeHTML(customer.phone)
                                : ""}
                        </p>
                    </div>

                    <span class="status-badge status-${status}">
                        ${escapeHTML(status)}
                    </span>

                </div>


                <div class="appointment-info-grid">

                    <div class="info-item">
                        <span>APPOINTMENT DATE</span>
                        <strong>${formatDate(booking.appointmentDate)}</strong>
                    </div>

                    <div class="info-item">
                        <span>START TIME</span>
                        <strong>${formatTime(booking.startTime)}</strong>
                    </div>

                    <div class="info-item">
                        <span>END TIME</span>
                        <strong>${formatTime(booking.endTime)}</strong>
                    </div>

                    <div class="info-item">
                        <span>DURATION</span>
                        <strong>${escapeHTML(booking.totalDuration || 0)} minutes</strong>
                    </div>

                </div>


                <div class="services-block">
                    <h4>BOOKED SERVICES</h4>

                    <div class="service-chips">
                        ${serviceNames || '<span class="service-chip">No services listed</span>'}
                    </div>
                </div>


                <div class="appointment-bottom">

                    <div class="booking-total">
                        Total amount:
                        <strong>₹${Number(booking.totalPrice || 0).toLocaleString("en-IN")}</strong>
                    </div>

                    <div class="action-buttons">
                        ${actionButtons}
                    </div>

                </div>

            </article>
        `;
    }).join("");
}


// UPDATE BOOKING STATUS

async function updateBookingStatus(bookingId, newStatus, button) {
    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "Updating...";

    try {
        const response = await fetch(
            `${API_URL}/appointments/${encodeURIComponent(bookingId)}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to update appointment.");
        }

        showToast(`Appointment ${newStatus} successfully.`);

        await loadAppointments();

    } catch (error) {
        button.disabled = false;
        button.textContent = originalText;

        showToast(error.message, "error");
    }
}


// BUTTON CLICK HANDLING

appointmentsList.addEventListener("click", event => {
    const button = event.target.closest(".action-btn");

    if (!button || button.disabled) return;

    const bookingId = button.dataset.id;
    const newStatus = button.dataset.status;

    if (!bookingId || !newStatus) return;

    updateBookingStatus(bookingId, newStatus, button);
});


// FILTER

statusFilter.addEventListener("change", renderAppointments);


// REFRESH

document.getElementById("refreshBtn").addEventListener("click", () => {
    loadAppointments();
});


// LOGOUT

document.getElementById("logoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.location.href = "/pages/auth/login.html";
});


// INITIAL LOAD

if (token && loggedInUser && loggedInUser.role === "salon_owner") {
    loadAppointments();
}
