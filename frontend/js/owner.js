const API_URL = "/api/owner";

let currentSalon = null;
let editingServiceId = null;
let toastTimer = null;

// GET LOGIN TOKEN
function getToken() {
    return sessionStorage.getItem("token");
}

// GET OWNER INFORMATION
function getOwner() {
    try {
        return JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
        return {};
    }
}

// AUTHENTICATION
function checkAuthentication() {
    const token = getToken();
    const user = getOwner();

    if (!token || user.role !== "salon_owner") {
        window.location.href = "/pages/auth/login.html";
        return false;
    }

    document.getElementById("ownerName").textContent =
        user.name || "Salon Owner";

    return true;
}

// SHOW POPUP
function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    const title = document.getElementById("toastTitle");
    const messageElement = document.getElementById("toastMessage");
    const icon = document.getElementById("toastIcon");

    if (!toast || !title || !messageElement || !icon) return;

    clearTimeout(toastTimer);

    toast.classList.remove("error", "show");

    if (type === "error") {
        toast.classList.add("error");
        title.textContent = "Something went wrong";
        icon.textContent = "!";
    } else {
        title.textContent = "Success!";
        icon.textContent = "✓";
    }

    messageElement.textContent = message;

    requestAnimationFrame(() => {
        toast.classList.add("show");
    });

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 4000);
}

// API REQUEST HELPER
async function apiRequest(url, method = "GET", body = null) {
    const options = {
        method,
        headers: {
            "Authorization": `Bearer ${getToken()}`,
            "Content-Type": "application/json"
        }
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        window.location.href = "/pages/auth/login.html";

        throw new Error(data.message || "Please log in again.");
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

// LOAD SALON
async function loadSalon() {
    try {
        const data = await apiRequest(`${API_URL}/salon`);

        currentSalon = data.salon || null;

        if (currentSalon) {
            fillSalonForm();
            document.getElementById("salonStatus").textContent = "Active";
            document.getElementById("salonSubmitBtn").textContent =
                "Update Salon";

            document.getElementById("serviceForm").classList.remove("hidden");
            document.getElementById("serviceHelp").textContent =
                "Add and manage the services offered by your salon.";
        } else {
            document.getElementById("salonStatus").textContent =
                "Not Registered";

            document.getElementById("salonSubmitBtn").textContent =
                "Register Salon";

            document.getElementById("serviceForm").classList.add("hidden");

            document.getElementById("serviceHelp").textContent =
                "Register your salon before adding services.";
        }

        renderServices();
        updateStatistics();

    } catch (error) {
        console.error("Load salon error:", error);
        showToast(error.message, "error");
    }
}

// FILL SALON FORM
function fillSalonForm() {
    if (!currentSalon) return;

    document.getElementById("salonName").value =
        currentSalon.name || "";

    document.getElementById("salonDescription").value =
        currentSalon.description || "";

    document.getElementById("salonAddress").value =
        currentSalon.address || "";

    document.getElementById("salonCity").value =
        currentSalon.city || "";

    document.getElementById("salonPhone").value =
        currentSalon.phone || "";
}

// REGISTER OR UPDATE SALON
document.getElementById("salonForm").addEventListener("submit", async function (event) {

    // PREVENT PAGE REFRESH
    event.preventDefault();

    const button = document.getElementById("salonSubmitBtn");

    const salonData = {
        name: document.getElementById("salonName").value.trim(),
        description: document.getElementById("salonDescription").value.trim(),
        address: document.getElementById("salonAddress").value.trim(),
        city: document.getElementById("salonCity").value.trim(),
        phone: document.getElementById("salonPhone").value.trim()
    };

    if (!salonData.name ||
        !salonData.address ||
        !salonData.city ||
        !salonData.phone) {
        showToast("Please complete all required salon details.", "error");
        return;
    }

    if (!/^[0-9]{10}$/.test(salonData.phone)) {
        showToast("Enter a valid 10-digit phone number.", "error");
        return;
    }

    const isUpdating = Boolean(currentSalon);

    button.disabled = true;
    button.textContent = isUpdating ? "Updating..." : "Registering...";

    try {
        const method = isUpdating ? "PUT" : "POST";

        const data = await apiRequest(
            `${API_URL}/salon`,
            method,
            salonData
        );

        currentSalon = data.salon;

        fillSalonForm();

        document.getElementById("salonStatus").textContent = "Active";
        document.getElementById("serviceForm").classList.remove("hidden");

        document.getElementById("serviceHelp").textContent =
            "Your salon is registered. You can now add services.";

        renderServices();
        updateStatistics();

        showToast(
            isUpdating
                ? "Your salon details have been updated."
                : "Your salon has been registered successfully!"
        );

        button.textContent = "Update Salon";

    } catch (error) {
        console.error("Salon submission error:", error);
        showToast(error.message, "error");

        button.textContent = isUpdating
            ? "Update Salon"
            : "Register Salon";

    } finally {
        button.disabled = false;
    }
});

// ADD OR UPDATE SERVICE
document.getElementById("serviceForm").addEventListener("submit", async function (event) {

    // PREVENT PAGE REFRESH
    event.preventDefault();

    if (!currentSalon) {
        showToast("Please register your salon first.", "error");
        return;
    }

    const button = document.getElementById("serviceSubmitBtn");

    const serviceData = {
        name: document.getElementById("serviceName").value.trim(),
        price: document.getElementById("servicePrice").value,
        duration: document.getElementById("serviceDuration").value,
        description: document.getElementById("serviceDescription").value.trim()
    };

    if (!serviceData.name ||
        serviceData.price === "" ||
        serviceData.duration === "") {
        showToast("Please fill all required service details.", "error");
        return;
    }

    if (!Number.isFinite(Number(serviceData.price)) ||
        Number(serviceData.price) < 0 ||
        !Number.isInteger(Number(serviceData.duration)) ||
        Number(serviceData.duration) <= 0) {
        showToast("Please enter a valid price and duration.", "error");
        return;
    }

    const isEditing = Boolean(editingServiceId);

    button.disabled = true;
    button.textContent = isEditing ? "Updating..." : "Adding...";

    try {
        let url = `${API_URL}/services`;
        let method = "POST";

        if (isEditing) {
            url += `/${encodeURIComponent(editingServiceId)}`;
            method = "PUT";
        }

        const data = await apiRequest(url, method, serviceData);

        currentSalon = data.salon;

        resetServiceForm();
        renderServices();
        updateStatistics();

        showToast(
            isEditing
                ? "Service updated successfully."
                : "New service added successfully."
        );

    } catch (error) {
        console.error("Service submission error:", error);
        showToast(error.message, "error");

    } finally {
        button.disabled = false;
        button.textContent = editingServiceId
            ? "Update Service"
            : "Add Service";
    }
});

// RESET SERVICE FORM
function resetServiceForm() {
    document.getElementById("serviceForm").reset();

    editingServiceId = null;

    document.getElementById("serviceSubmitBtn").textContent =
        "Add Service";

    document.getElementById("cancelEditBtn").classList.add("hidden");
}

// EDIT SERVICE
function editService(serviceId) {
    if (!currentSalon) return;

    const service = currentSalon.services.find(
        item => item._id === serviceId
    );

    if (!service) {
        showToast("Service not found.", "error");
        return;
    }

    editingServiceId = serviceId;

    document.getElementById("serviceName").value =
        service.name || "";

    document.getElementById("servicePrice").value =
        service.price ?? "";

    document.getElementById("serviceDuration").value =
        service.duration ?? "";

    document.getElementById("serviceDescription").value =
        service.description || "";

    document.getElementById("serviceSubmitBtn").textContent =
        "Update Service";

    document.getElementById("cancelEditBtn").classList.remove("hidden");

    document.getElementById("services-section").scrollIntoView({
        behavior: "smooth"
    });
}

// CANCEL SERVICE EDIT
document.getElementById("cancelEditBtn").addEventListener("click", function () {
    resetServiceForm();
});

// DELETE SERVICE
async function deleteService(serviceId) {
    const confirmed = window.confirm(
        "Are you sure you want to delete this service?"
    );

    if (!confirmed) return;

    try {
        const data = await apiRequest(
            `${API_URL}/services/${encodeURIComponent(serviceId)}`,
            "DELETE"
        );

        currentSalon = data.salon;

        renderServices();
        updateStatistics();

        showToast("Service deleted successfully.");

    } catch (error) {
        console.error("Delete service error:", error);
        showToast(error.message, "error");
    }
}

// ESCAPE HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

// DISPLAY SERVICES
function renderServices() {
    const serviceList = document.getElementById("serviceList");

    if (!currentSalon || !currentSalon.services ||
        currentSalon.services.length === 0) {

        serviceList.innerHTML =
            '<p class="empty-message">No services added yet. Add your first service above.</p>';

        return;
    }

    serviceList.innerHTML = currentSalon.services.map(service => `
        <div class="service-item">

            <div class="service-info">
                <h3>${escapeHTML(service.name)}</h3>

                <p>${escapeHTML(service.description || "No description provided.")}</p>

                <p>Duration: ${escapeHTML(service.duration)} minutes</p>

                <div class="service-price">
                    ₹${Number(service.price).toLocaleString("en-IN")}
                </div>
            </div>

            <div class="service-actions">

                <button
                    type="button"
                    class="edit-btn"
                    data-action="edit"
                    data-id="${escapeHTML(service._id)}">
                    Edit
                </button>

                <button
                    type="button"
                    class="delete-btn"
                    data-action="delete"
                    data-id="${escapeHTML(service._id)}">
                    Delete
                </button>

            </div>

        </div>
    `).join("");
}

// SERVICE BUTTON EVENTS
document.getElementById("serviceList").addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const serviceId = button.dataset.id;

    if (button.dataset.action === "edit") {
        editService(serviceId);
    }

    if (button.dataset.action === "delete") {
        deleteService(serviceId);
    }
});

// UPDATE STATISTICS
function updateStatistics() {
    const services = currentSalon?.services || [];

    document.getElementById("serviceCount").textContent =
        services.length;

    const prices = services.map(service => Number(service.price))
        .filter(price => Number.isFinite(price) && price >= 0);

    const minimumPrice = prices.length
        ? Math.min(...prices)
        : 0;

    document.getElementById("startingPrice").textContent =
        `₹${minimumPrice.toLocaleString("en-IN")}`;
}

// LOGOUT
document.getElementById("logoutBtn").addEventListener("click", function () {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.location.href = "/pages/auth/login.html";
});

// NAVIGATION ACTIVE STATE
document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function () {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");
    });
});

// START DASHBOARD
document.addEventListener("DOMContentLoaded", function () {
    if (!checkAuthentication()) return;

    loadSalon();
});