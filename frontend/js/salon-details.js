
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

let currentSalon = null;

function getSelectedServices() {
    return Array.from(
        document.querySelectorAll(".service-checkbox:checked")
    ).map(checkbox => checkbox.value);
}

function updateBookingSelection() {
    const selectedIds = getSelectedServices();
    const summary = document.getElementById("selectionSummary");
    const button = document.getElementById("bookSelectedBtn");

    if (!summary || !button) return;

    if (selectedIds.length === 0) {
        summary.textContent = "No services selected.";
        button.disabled = true;
        return;
    }

    const selectedServices = currentSalon.services.filter(service =>
        selectedIds.includes(String(service._id))
    );

    const total = selectedServices.reduce(
        (sum, service) => sum + Number(service.price || 0), 0
    );

    summary.textContent =
        `${selectedServices.length} service(s) selected · Total: ₹${total.toLocaleString("en-IN")}`;

    button.disabled = false;
}

async function loadSalonDetails() {
    const information = document.getElementById("salonInformation");
    const serviceList = document.getElementById("serviceList");

    const params = new URLSearchParams(window.location.search);
    const salonId = params.get("id");

    if (!salonId) {
        information.innerHTML =
            "<h2>Salon not selected</h2><p>Please return and choose a salon.</p>";
        serviceList.innerHTML = "";
        return;
    }

    try {
        const response = await fetch(
            `/api/salons/${encodeURIComponent(salonId)}`
        );

        const data = await response.json();

        if (!response.ok || !data.salon) {
            throw new Error(data.message || "Salon could not be found.");
        }

        currentSalon = data.salon;

        information.innerHTML = `
            <span class="eyebrow">WELCOME TO PROSALOON</span>
            <h1>${escapeHTML(currentSalon.name)}</h1>
            <p>${escapeHTML(currentSalon.description || "Explore our professional services.")}</p>
            <p class="salon-location">
                📍 ${escapeHTML(currentSalon.address)}, ${escapeHTML(currentSalon.city)}
            </p>
            <p>Contact: ${escapeHTML(currentSalon.phone || "Contact details unavailable")}</p>
        `;

        const services = currentSalon.services || [];

        if (services.length === 0) {
            serviceList.innerHTML =
                "<p>This salon has not added any services yet.</p>";
            return;
        }

        serviceList.innerHTML = services.map(service => `
            <article class="service-card">
                <div class="service-select">
                    <label>
                        <input
                            type="checkbox"
                            class="service-checkbox"
                            value="${escapeHTML(service._id)}"
                        >
                        <span>Select this service</span>
                    </label>

                    <h3>${escapeHTML(service.name)}</h3>
                    <p>${escapeHTML(service.description || "Professional salon service.")}</p>
                </div>

                <div class="service-price">
                    <strong>₹${Number(service.price).toLocaleString("en-IN")}</strong>
                    <span>${Number(service.duration)} minutes</span>
                </div>
            </article>
        `).join("");

        serviceList.addEventListener("change", event => {
            if (event.target.classList.contains("service-checkbox")) {
                updateBookingSelection();
            }
        });

        document.getElementById("bookSelectedBtn").addEventListener("click", () => {
            const selectedIds = getSelectedServices();

            if (selectedIds.length === 0) {
                alert("Please select at least one service.");
                return;
            }

            const bookingParams = new URLSearchParams();
            bookingParams.set("salonId", String(currentSalon._id));

            selectedIds.forEach(id => {
                bookingParams.append("serviceId", id);
            });

            window.location.href =
                `/pages/customer/book-appointment.html?${bookingParams.toString()}`;
        });

    } catch (error) {
        information.innerHTML =
            `<h2>Unable to load salon</h2><p>${escapeHTML(error.message)}</p>`;
        serviceList.innerHTML = "";
    }
}

document.addEventListener("DOMContentLoaded", loadSalonDetails);
