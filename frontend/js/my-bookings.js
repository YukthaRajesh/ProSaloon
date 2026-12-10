
const bookingList = document.getElementById("bookingList");

function escapeBookingText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatBookingDate(date) {
    const parsed = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

async function loadMyBookings() {
    const token = sessionStorage.getItem("token");

    if (!token) {
        window.location.href = "/pages/auth/login.html";
        return;
    }

    try {
        const response = await fetch("/api/bookings/my-bookings", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load bookings.");
        }

        const bookings = data.bookings || [];

        if (bookings.length === 0) {
            bookingList.innerHTML = `
                <div class="empty-bookings">
                    <h2>No Bookings Yet</h2>
                    <p>You haven't booked any salon appointments.</p>
                    <a href="/pages/customer/dashboard.html">Explore Salons</a>
                </div>
            `;
            return;
        }

        bookingList.innerHTML = bookings.map(booking => {
            const salon = booking.salon || {};
            const services = booking.services || [];
            const status = String(booking.status || "pending").toLowerCase();

            const canCancel = ["pending", "confirmed"].includes(status);

            return `
                <article class="booking-card">
                    <div class="booking-card-header">
                        <div>
                            <h2>${escapeBookingText(salon.name || "Salon")}</h2>
                            <p>${escapeBookingText(salon.address || "")}</p>
                            <p>${escapeBookingText(salon.city || "")}</p>
                        </div>

                        <span class="booking-status ${escapeBookingText(status)}">
                            ${escapeBookingText(status)}
                        </span>
                    </div>

                    <div class="booking-services">
                        ${services.map(service => `
                            <div class="booking-service-item">
                                <span>${escapeBookingText(service.name)}</span>
                                <strong>₹${Number(service.price).toLocaleString("en-IN")}</strong>
                            </div>
                        `).join("")}
                    </div>

                    <div class="booking-details">
                        <div>
                            <span class="booking-detail-label">Appointment Date</span>
                            <span class="booking-detail-value">
                                ${escapeBookingText(formatBookingDate(booking.appointmentDate))}
                            </span>
                        </div>

                        <div>
                            <span class="booking-detail-label">Time</span>
                            <span class="booking-detail-value">
                                ${escapeBookingText(booking.startTime)} - ${escapeBookingText(booking.endTime)}
                            </span>
                        </div>

                        <div>
                            <span class="booking-detail-label">Duration</span>
                            <span class="booking-detail-value">
                                ${Number(booking.totalDuration)} minutes
                            </span>
                        </div>
                    </div>

                    <div class="booking-card-footer">
                        <div class="booking-total">
                            Total: ₹${Number(booking.totalPrice).toLocaleString("en-IN")}
                        </div>

                        ${canCancel ? `
                            <button
                                class="cancel-booking-btn"
                                data-id="${escapeBookingText(booking._id)}">
                                Cancel Booking
                            </button>
                        ` : ""}
                    </div>
                </article>
            `;
        }).join("");

    } catch (error) {
        bookingList.innerHTML =
            `<p>${escapeBookingText(error.message)}</p>`;
    }
}

bookingList.addEventListener("click", async event => {
    const button = event.target.closest(".cancel-booking-btn");

    if (!button) return;

    const bookingId = button.dataset.id;

    if (!confirm("Are you sure you want to cancel this appointment?")) {
        return;
    }

    button.disabled = true;
    button.textContent = "Cancelling...";

    try {
        const response = await fetch(
            `/api/bookings/${encodeURIComponent(bookingId)}/cancel`,
            {
                method: "PATCH",
                headers: {
                    "Authorization": `Bearer ${sessionStorage.getItem("token")}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to cancel booking.");
        }

        alert("Your booking has been cancelled.");
        await loadMyBookings();

    } catch (error) {
        alert(error.message);
        button.disabled = false;
        button.textContent = "Cancel Booking";
    }
});

document.addEventListener("DOMContentLoaded", loadMyBookings);
