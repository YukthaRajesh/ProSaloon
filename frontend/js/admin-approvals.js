
document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "/api/admin/salons";
    const token = sessionStorage.getItem("token");

    const container = document.getElementById("pendingApprovalsContainer");
    const countElement = document.getElementById("pendingApprovalsCount");
    const refreshButton = document.getElementById("refreshApprovals");

    if (!container || !countElement) return;

    let loading = false;

    const escapeHTML = value =>
        String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

    function showToast(message, type = "success") {
        const toast = document.getElementById("toast");

        if (!toast) {
            alert(message);
            return;
        }

        toast.textContent = message;
        toast.className = `toast show ${type}`;

        clearTimeout(showToast.timer);

        showToast.timer = setTimeout(() => {
            toast.className = "toast";
        }, 3000);
    }

    async function loadPendingApprovals() {
        if (loading) return;

        loading = true;
        container.innerHTML = `
            <div class="approval-loading">Loading salon requests...</div>
        `;

        try {
            if (!token) {
                throw new Error("Your admin session has expired. Please log in again.");
            }

            const response = await fetch(
                `${API_URL}/pending-approval`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to load requests.");
            }

            const salons = result.salons || [];

            countElement.textContent =
                `${salons.length} salon request${salons.length === 1 ? "" : "s"} awaiting review`;

            renderApprovals(salons);

        } catch (error) {
            console.error("Salon approvals:", error);

            container.innerHTML = `
                <div class="approval-error">
                    ${escapeHTML(error.message)}
                </div>
            `;

            countElement.textContent = "Unable to load requests";

        } finally {
            loading = false;
        }
    }

    function renderApprovals(salons) {
        if (!salons.length) {
            container.innerHTML = `
                <div class="approval-empty">
                    <div class="approval-empty-icon">✓</div>
                    <h3>All caught up!</h3>
                    <p>There are currently no salon registrations waiting for approval.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = salons.map(salon => {
            const owner = salon.owner || {};

            const services = Array.isArray(salon.services)
                ? salon.services
                : [];

            const serviceHTML = services.length
                ? services.map(service => `
                    <span class="approval-service">
                        ${escapeHTML(service.name || "Service")}
                    </span>
                `).join("")
                : `<span class="approval-no-services">No services added yet</span>`;

            return `
                <article class="approval-card" data-salon-id="${escapeHTML(salon._id)}">

                    <div class="approval-card-header">
                        <div class="approval-salon-symbol">✂</div>

                        <div class="approval-salon-title">
                            <h3>${escapeHTML(salon.name)}</h3>
                            <span>Submitted ${escapeHTML(
                                salon.createdAt
                                    ? new Date(salon.createdAt).toLocaleDateString("en-IN")
                                    : "Date unavailable"
                            )}</span>
                        </div>

                        <span class="approval-pending-badge">
                            Pending Review
                        </span>
                    </div>

                    <div class="approval-card-details">

                        <div class="approval-detail">
                            <span>LOCATION</span>
                            <strong>${escapeHTML(salon.address || "Not provided")}</strong>
                            <small>${escapeHTML(salon.city || "")}</small>
                        </div>

                        <div class="approval-detail">
                            <span>CONTACT</span>
                            <strong>${escapeHTML(salon.phone || "Not provided")}</strong>
                        </div>

                        <div class="approval-detail">
                            <span>SALON OWNER</span>
                            <strong>${escapeHTML(owner.name || "Unknown owner")}</strong>
                            <small>${escapeHTML(owner.email || "No email available")}</small>
                        </div>

                    </div>

                    <div class="approval-description">
                        <span>ABOUT THE SALON</span>
                        <p>${escapeHTML(salon.description || "No description provided.")}</p>
                    </div>

                    <div class="approval-services">
                        <span class="approval-label">SERVICES</span>
                        <div class="approval-service-list">
                            ${serviceHTML}
                        </div>
                    </div>

                    <div class="approval-card-footer">
                        <span class="approval-id">
                            Salon ID: ${escapeHTML(String(salon._id).slice(-8).toUpperCase())}
                        </span>

                        <div class="approval-actions">
                            <button
                                class="approval-reject-btn"
                                data-action="reject"
                                data-id="${escapeHTML(salon._id)}">
                                Reject
                            </button>

                            <button
                                class="approval-approve-btn"
                                data-action="approve"
                                data-id="${escapeHTML(salon._id)}">
                                ✓ Approve Salon
                            </button>
                        </div>
                    </div>

                </article>
            `;
        }).join("");
    }

    async function updateApproval(id, status, button) {
        const actionText = status === "approved" ? "approve" : "reject";

        if (!confirm(`Are you sure you want to ${actionText} this salon?`)) {
            return;
        }

        button.disabled = true;
        button.textContent = "Processing...";

        try {
            const response = await fetch(`${API_URL}/${id}/approval`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ status })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to update salon.");
            }

            showToast(result.message || "Salon approval updated.");

            await loadPendingApprovals();

        } catch (error) {
            showToast(error.message, "error");
            button.disabled = false;
            button.textContent =
                status === "approved" ? "✓ Approve Salon" : "Reject";
        }
    }

    container.addEventListener("click", event => {
        const button = event.target.closest("[data-action][data-id]");

        if (!button || button.disabled) return;

        const status = button.dataset.action === "approve"
            ? "approved"
            : "rejected";

        updateApproval(button.dataset.id, status, button);
    });

    if (refreshButton) {
        refreshButton.addEventListener("click", loadPendingApprovals);
    }

    // Load when the approvals page is selected
    document.querySelectorAll('[data-section="approvals"]').forEach(link => {
        link.addEventListener("click", loadPendingApprovals);
    });

    // Also support opening the approvals page directly with its URL hash
    if (window.location.hash === "#approvals") {
        loadPendingApprovals();
    }

});
