
const API = "/api/admin";

// ==========================================
// AUTHENTICATION
// ==========================================
const token = sessionStorage.getItem("token");
let currentUser = JSON.parse(sessionStorage.getItem("user") || "null");

if (!token || !currentUser || currentUser.role !== "admin") {
    window.location.href = "/pages/auth/login.html";
}

let usersData = [];
let salonsData = [];
let appointmentsData = [];

const element = (id) => document.getElementById(id);


// ==========================================
// HTML ESCAPING
// ==========================================
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// ==========================================
// TOAST
// ==========================================
function showToast(message, type = "success") {
    const toast = element("toast");

    toast.textContent = message;
    toast.className = `toast show ${type}`;

    setTimeout(() => {
        toast.className = "toast";
    }, 3000);
}


// ==========================================
// API REQUEST
// ==========================================
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}


// ==========================================
// FORMATTING HELPERS
// ==========================================
function formatDate(dateValue) {
    if (!dateValue) return "—";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return escapeHTML(dateValue);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatCurrency(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });
}

function getInitial(name) {
    return String(name || "U").trim().charAt(0).toUpperCase();
}

function statusBadge(status) {
    const safeStatus = String(status || "unknown").toLowerCase();

    return `
        <span class="status-badge status-${escapeHTML(safeStatus)}">
            ${escapeHTML(safeStatus)}
        </span>
    `;
}

function roleBadge(role) {
    const safeRole = String(role || "customer");

    return `
        <span class="role-badge role-${escapeHTML(safeRole)}">
            ${escapeHTML(safeRole.replace("_", " "))}
        </span>
    `;
}


// ==========================================
// ADMIN PROFILE
// ==========================================
function loadAdminProfile() {
    const name = currentUser.name || "Administrator";

    element("sidebarAdminName").textContent = name;
    element("topAdminName").textContent = name;
    element("welcomeAdminName").textContent = name;

    element("adminAvatar").textContent = getInitial(name);
    element("topAvatar").textContent = getInitial(name);
}


// ==========================================
// SIDEBAR NAVIGATION
// ==========================================
const navLinks = document.querySelectorAll(".nav-link");
const sections = document.querySelectorAll(".dashboard-section");

const pageTitles = {
    overview: "Dashboard Overview",
    users: "Users Management",
    salons: "Salon Management",
    appointments: "Appointment Management"
};

function showSection(sectionName) {
    const selectedSection = element(sectionName);

    if (!selectedSection) return;

    sections.forEach(section => {
        section.classList.remove("active");
    });

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.section === sectionName
        );
    });

    selectedSection.classList.add("active");

    element("pageTitle").textContent =
        pageTitles[sectionName] || "Admin Dashboard";

    element("sidebar").classList.remove("open");

    if (sectionName === "overview") loadOverview();
    if (sectionName === "users") loadUsers();
    if (sectionName === "salons") loadSalons();
    if (sectionName === "appointments") loadAppointments();
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const sectionName = link.dataset.section;

        showSection(sectionName);
        history.replaceState(null, "", `#${sectionName}`);
    });
});


// ==========================================
// MOBILE MENU
// ==========================================
element("menuToggle").addEventListener("click", () => {
    element("sidebar").classList.toggle("open");
});


// ==========================================
// LOGOUT
// ==========================================
element("logoutBtn").addEventListener("click", () => {
    if (!confirm("Are you sure you want to logout?")) return;

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.location.href = "/pages/auth/login.html";
});


// ==========================================
// OVERVIEW
// ==========================================
async function loadOverview() {
    try {
        const data = await apiRequest("/overview");
        const overview = data.overview;

        element("totalUsers").textContent = overview.totalUsers ?? 0;
        element("totalCustomers").textContent = overview.totalCustomers ?? 0;
        element("totalOwners").textContent = overview.totalOwners ?? 0;
        element("totalSalons").textContent = overview.totalSalons ?? 0;
        element("totalBookings").textContent = overview.totalBookings ?? 0;
        element("pendingBookings").textContent = overview.pendingBookings ?? 0;

        element("summaryPending").textContent = overview.pendingBookings ?? 0;
        element("summaryConfirmed").textContent = overview.confirmedBookings ?? 0;
        element("summaryCompleted").textContent = overview.completedBookings ?? 0;

    } catch (error) {
        showToast(error.message, "error");
    }
}


// ==========================================
// USERS MANAGEMENT
// ==========================================
async function loadUsers() {
    element("usersTableBody").innerHTML = `
        <tr><td colspan="6" class="loading-cell">Loading users...</td></tr>
    `;

    try {
        const data = await apiRequest("/users");

        usersData = data.users || [];
        renderUsers();

    } catch (error) {
        element("usersTableBody").innerHTML = `
            <tr><td colspan="6" class="empty-cell">
                ${escapeHTML(error.message)}
            </td></tr>
        `;

        showToast(error.message, "error");
    }
}


function renderUsers() {
    const search = element("userSearch").value.trim().toLowerCase();
    const role = element("userRoleFilter").value;

    const filteredUsers = usersData.filter(user => {
        const matchesSearch =
            (user.name || "").toLowerCase().includes(search) ||
            (user.email || "").toLowerCase().includes(search) ||
            (user.phone || "").includes(search);

        const matchesRole = role === "all" || user.role === role;

        return matchesSearch && matchesRole;
    });

    element("usersCount").textContent =
        `${filteredUsers.length} of ${usersData.length} accounts`;

    if (!filteredUsers.length) {
        element("usersTableBody").innerHTML = `
            <tr><td colspan="6" class="empty-cell">
                No matching user accounts found.
            </td></tr>
        `;
        return;
    }

    element("usersTableBody").innerHTML = filteredUsers.map(user => {
        const isActive = user.isActive !== false;
        const isCurrentAdmin =
            String(user._id) === String(currentUser._id);

        let action = "—";

        if (!isCurrentAdmin && user.role !== "admin") {
            action = `
                <button
                    class="action-btn ${isActive ? "deactivate-btn" : "activate-btn"}"
                    data-user-id="${escapeHTML(user._id)}"
                    data-active="${isActive}">
                    ${isActive ? "Deactivate" : "Activate"}
                </button>
            `;
        }

        return `
            <tr>
                <td>
                    <div class="user-cell">
                        <div class="user-avatar">
                            ${escapeHTML(getInitial(user.name))}
                        </div>
                        <div class="user-info">
                            <strong>${escapeHTML(user.name)}</strong>
                            <span>${escapeHTML(user.email)}</span>
                        </div>
                    </div>
                </td>

                <td>${escapeHTML(user.phone || "—")}</td>
                <td>${roleBadge(user.role || "customer")}</td>
                <td>${formatDate(user.createdAt)}</td>

                <td>
                    ${statusBadge(isActive ? "active" : "inactive")}
                </td>

                <td>${action}</td>
            </tr>
        `;
    }).join("");
}


element("userSearch").addEventListener("input", renderUsers);
element("userRoleFilter").addEventListener("change", renderUsers);


element("usersTableBody").addEventListener("click", async event => {
    const button = event.target.closest("[data-user-id]");

    if (!button) return;

    const userId = button.dataset.userId;
    const currentlyActive = button.dataset.active === "true";
    const newStatus = !currentlyActive;

    const action = newStatus ? "activate" : "deactivate";

    if (!confirm(`Are you sure you want to ${action} this account?`)) {
        return;
    }

    button.disabled = true;

    try {
        const data = await apiRequest(`/users/${userId}/status`, {
            method: "PATCH",
            body: JSON.stringify({ isActive: newStatus })
        });

        showToast(data.message || "User status updated.");

        await loadUsers();
        await loadOverview();

    } catch (error) {
        showToast(error.message, "error");
        button.disabled = false;
    }
});


// ==========================================
// SALON MANAGEMENT
// ==========================================
async function loadSalons() {
    element("salonsTableBody").innerHTML = `
        <tr><td colspan="6" class="loading-cell">Loading salons...</td></tr>
    `;

    try {
        const data = await apiRequest("/salons");

        salonsData = data.salons || [];
        renderSalons();

    } catch (error) {
        element("salonsTableBody").innerHTML = `
            <tr><td colspan="6" class="empty-cell">
                ${escapeHTML(error.message)}
            </td></tr>
        `;

        showToast(error.message, "error");
    }
}


function renderSalons() {
    const search = element("salonSearch").value.trim().toLowerCase();
    const status = element("salonStatusFilter").value;

    const filteredSalons = salonsData.filter(salon => {
        const owner = salon.owner || {};

        const matchesSearch =
            (salon.name || "").toLowerCase().includes(search) ||
            (salon.city || "").toLowerCase().includes(search) ||
            (owner.name || "").toLowerCase().includes(search);

        const isActive = salon.isActive !== false;

        const matchesStatus =
            status === "all" ||
            (status === "active" && isActive) ||
            (status === "inactive" && !isActive);

        return matchesSearch && matchesStatus;
    });

    element("salonsCount").textContent =
        `${filteredSalons.length} of ${salonsData.length} salons`;

    if (!filteredSalons.length) {
        element("salonsTableBody").innerHTML = `
            <tr><td colspan="6" class="empty-cell">
                No salons found.
            </td></tr>
        `;
        return;
    }

    element("salonsTableBody").innerHTML = filteredSalons.map(salon => {
        const owner = salon.owner || {};
        const isActive = salon.isActive !== false;

        return `
            <tr>
                <td>
                    <div class="salon-name">${escapeHTML(salon.name)}</div>
                    <span class="salon-subtext">
                        ${escapeHTML(salon.description || "Salon")}
                    </span>
                </td>

                <td>
                    ${escapeHTML(salon.city || "—")}
                    <span class="salon-subtext">
                        ${escapeHTML(salon.address || "")}
                    </span>
                </td>

                <td>
                    <div class="user-info">
                        <strong>${escapeHTML(owner.name || "Not assigned")}</strong>
                        <span>${escapeHTML(owner.email || "No owner email")}</span>
                    </div>
                </td>

                <td>${escapeHTML(salon.phone || owner.phone || "—")}</td>

                <td>${statusBadge(isActive ? "active" : "inactive")}</td>

                <td>
                    <button
                        class="action-btn ${isActive ? "deactivate-btn" : "activate-btn"}"
                        data-salon-id="${escapeHTML(salon._id)}"
                        data-active="${isActive}">
                        ${isActive ? "Deactivate" : "Activate"}
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}


element("salonSearch").addEventListener("input", renderSalons);
element("salonStatusFilter").addEventListener("change", renderSalons);


element("salonsTableBody").addEventListener("click", async event => {
    const button = event.target.closest("[data-salon-id]");

    if (!button) return;

    const salonId = button.dataset.salonId;
    const currentlyActive = button.dataset.active === "true";
    const newStatus = !currentlyActive;

    const action = newStatus ? "activate" : "deactivate";

    if (!confirm(`Are you sure you want to ${action} this salon?`)) {
        return;
    }

    button.disabled = true;

    try {
        const data = await apiRequest(`/salons/${salonId}/status`, {
            method: "PATCH",
            body: JSON.stringify({ isActive: newStatus })
        });

        showToast(data.message || "Salon status updated.");

        await loadSalons();
        await loadOverview();

    } catch (error) {
        showToast(error.message, "error");
        button.disabled = false;
    }
});


// ==========================================
// APPOINTMENTS MANAGEMENT
// ==========================================
async function loadAppointments() {
    element("appointmentsTableBody").innerHTML = `
        <tr><td colspan="8" class="loading-cell">Loading appointments...</td></tr>
    `;

    try {
        const data = await apiRequest("/bookings");

        appointmentsData = data.bookings || [];
        renderAppointments();

    } catch (error) {
        element("appointmentsTableBody").innerHTML = `
            <tr><td colspan="8" class="empty-cell">
                ${escapeHTML(error.message)}
            </td></tr>
        `;

        showToast(error.message, "error");
    }
}


// Generate actions according to current booking status
function appointmentActions(booking) {
    const id = escapeHTML(booking._id);
    const status = booking.status;

    if (status === "pending") {
        return `
            <div class="admin-action-group">
                <button class="action-btn activate-btn"
                    data-booking-id="${id}"
                    data-status="confirmed">Confirm</button>

                <button class="action-btn reject-btn"
                    data-booking-id="${id}"
                    data-status="rejected">Reject</button>

                <button class="action-btn deactivate-btn"
                    data-booking-id="${id}"
                    data-status="cancelled">Cancel</button>
            </div>
        `;
    }

    if (status === "confirmed") {
        return `
            <div class="admin-action-group">
                <button class="action-btn complete-btn"
                    data-booking-id="${id}"
                    data-status="completed">Complete</button>

                <button class="action-btn deactivate-btn"
                    data-booking-id="${id}"
                    data-status="cancelled">Cancel</button>
            </div>
        `;
    }

    return `<span class="no-action">No actions</span>`;
}


function renderAppointments() {
    const search = element("appointmentSearch").value.trim().toLowerCase();
    const status = element("appointmentStatusFilter").value;

    const filteredBookings = appointmentsData.filter(booking => {
        const customer = booking.customer || {};
        const salon = booking.salon || {};

        const matchesSearch =
            (customer.name || "").toLowerCase().includes(search) ||
            (customer.email || "").toLowerCase().includes(search) ||
            (salon.name || "").toLowerCase().includes(search);

        const matchesStatus =
            status === "all" || booking.status === status;

        return matchesSearch && matchesStatus;
    });

    const pending = appointmentsData.filter(b => b.status === "pending").length;
    const confirmed = appointmentsData.filter(b => b.status === "confirmed").length;
    const completed = appointmentsData.filter(b => b.status === "completed").length;

    element("appointmentTotal").textContent = appointmentsData.length;
    element("appointmentPending").textContent = pending;
    element("appointmentConfirmed").textContent = confirmed;
    element("appointmentCompleted").textContent = completed;

    element("appointmentsCount").textContent =
        `${filteredBookings.length} of ${appointmentsData.length} appointments`;

    if (!filteredBookings.length) {
        element("appointmentsTableBody").innerHTML = `
            <tr><td colspan="8" class="empty-cell">
                No matching appointments found.
            </td></tr>
        `;
        return;
    }

    element("appointmentsTableBody").innerHTML = filteredBookings.map(booking => {
        const customer = booking.customer || {};
        const salon = booking.salon || {};

        const services = (booking.services || [])
            .map(service => escapeHTML(service.name))
            .join(", ") || "—";

        const appointmentDate = formatDate(booking.appointmentDate);

        return `
            <tr>
                <td>
                    <strong>#${escapeHTML(String(booking._id || "").slice(-7).toUpperCase())}</strong>
                    <span class="salon-subtext">
                        ${formatDate(booking.createdAt)}
                    </span>
                </td>

                <td>
                    <div class="user-info">
                        <strong>${escapeHTML(customer.name || "Customer unavailable")}</strong>
                        <span>${escapeHTML(customer.email || "")}</span>
                    </div>
                </td>

                <td>
                    <div class="salon-name">${escapeHTML(salon.name || "Salon unavailable")}</div>
                    <span class="salon-subtext">${escapeHTML(salon.city || "")}</span>
                </td>

                <td>
                    <strong>${appointmentDate}</strong>
                    <span class="salon-subtext">
                        ${escapeHTML(booking.startTime || "—")} –
                        ${escapeHTML(booking.endTime || "—")}
                    </span>
                </td>

                <td>
                    <div class="service-list">${services}</div>
                </td>

                <td>
                    <strong>${formatCurrency(booking.totalPrice)}</strong>
                </td>

                <td>${statusBadge(booking.status)}</td>

                <td>${appointmentActions(booking)}</td>
            </tr>
        `;
    }).join("");
}


element("appointmentSearch").addEventListener("input", renderAppointments);
element("appointmentStatusFilter").addEventListener("change", renderAppointments);


// Handle appointment action buttons
element("appointmentsTableBody").addEventListener("click", async event => {
    const button = event.target.closest("[data-booking-id][data-status]");

    if (!button) return;

    const bookingId = button.dataset.bookingId;
    const newStatus = button.dataset.status;

    const actionMessages = {
        confirmed: "confirm",
        rejected: "reject",
        cancelled: "cancel",
        completed: "mark as completed"
    };

    const action = actionMessages[newStatus];

    if (!action) return;

    if (!confirm(`Are you sure you want to ${action} this appointment?`)) {
        return;
    }

    button.disabled = true;

    try {
        const data = await apiRequest(`/bookings/${bookingId}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: newStatus })
        });

        showToast(data.message || `Appointment ${newStatus} successfully.`);

        await loadAppointments();
        await loadOverview();

    } catch (error) {
        showToast(error.message, "error");
        button.disabled = false;
    }
});


// ==========================================
// REFRESH BUTTONS
// ==========================================
element("refreshOverview").addEventListener("click", async () => {
    await loadOverview();
    showToast("Dashboard statistics refreshed.");
});

element("refreshUsers").addEventListener("click", loadUsers);
element("refreshSalons").addEventListener("click", loadSalons);
element("refreshAppointments").addEventListener("click", loadAppointments);


// ==========================================
// START DASHBOARD
// ==========================================
loadAdminProfile();

const initialSection = location.hash.replace("#", "");

if (pageTitles[initialSection]) {
    showSection(initialSection);
} else {
    showSection("overview");
}
