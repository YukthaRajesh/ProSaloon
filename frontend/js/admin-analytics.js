
document.addEventListener("DOMContentLoaded", () => {

    const API_URL = "/api/admin/analytics";
    const token = sessionStorage.getItem("token");

    let monthlyChart = null;
    let statusChart = null;

    const monthlyCanvas = document.getElementById("monthlyBookingsChart");
    const statusCanvas = document.getElementById("bookingStatusChart");

    const recentBody = document.getElementById("recentAppointmentsBody");
    const legendContainer = document.getElementById("bookingStatusLegend");

    if (!monthlyCanvas || !statusCanvas || !recentBody) {
        return;
    }

    const escapeHTML = value => {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    };

    const formatCurrency = amount => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }).format(Number(amount) || 0);
    };

    const formatDate = date => {
        if (!date) return "Not specified";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) {
            return "Not specified";
        }

        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const getStatusClass = status => {
        const allowed = [
            "pending",
            "confirmed",
            "completed",
            "rejected",
            "cancelled"
        ];

        return allowed.includes(status) ? status : "pending";
    };

    // Fetch analytics from the protected admin API
    async function loadAnalytics() {
        try {
            if (!token) {
                throw new Error("Admin login session not found. Please log in again.");
            }

            const response = await fetch(API_URL, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to load analytics.");
            }

            const analytics = result.analytics;

            renderMonthlyChart(analytics.monthlyBookings || []);
            renderStatusChart(analytics.bookingStatuses || []);
            renderRecentAppointments(analytics.recentBookings || []);

        } catch (error) {
            console.error("Analytics error:", error);

            recentBody.innerHTML = `
                <tr>
                    <td colspan="6" class="analytics-error">
                        ${escapeHTML(error.message)}
                    </td>
                </tr>
            `;

            if (legendContainer) {
                legendContainer.innerHTML = "";
            }
        }
    }

    // Monthly bookings bar chart
    function renderMonthlyChart(data) {
        if (monthlyChart) {
            monthlyChart.destroy();
        }

        monthlyChart = new Chart(monthlyCanvas, {
            type: "bar",

            data: {
                labels: data.map(item => item.month),

                datasets: [{
                    label: "Bookings",
                    data: data.map(item => item.total),

                    backgroundColor: "#c9a45c",
                    hoverBackgroundColor: "#a77e35",

                    borderRadius: 6,
                    maxBarThickness: 38
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        backgroundColor: "#201d18",
                        padding: 12,
                        callbacks: {
                            label: context =>
                                ` ${context.parsed.y} bookings`
                        }
                    }
                },

                scales: {
                    x: {
                        grid: {
                            display: false
                        },

                        ticks: {
                            color: "#858078",
                            font: {
                                size: 10
                            }
                        },

                        border: {
                            display: false
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            precision: 0,
                            color: "#858078",
                            font: {
                                size: 10
                            }
                        },

                        grid: {
                            color: "#f0eee9",
                            drawBorder: false
                        },

                        border: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    // Booking status doughnut chart
    function renderStatusChart(data) {
        const colors = {
            pending: "#dca344",
            confirmed: "#5685c4",
            completed: "#36976b",
            rejected: "#c75b5b",
            cancelled: "#958a9d"
        };

        const labels = data.map(item =>
            item.status.charAt(0).toUpperCase() + item.status.slice(1)
        );

        const values = data.map(item => item.total);

        if (statusChart) {
            statusChart.destroy();
        }

        statusChart = new Chart(statusCanvas, {
            type: "doughnut",

            data: {
                labels,

                datasets: [{
                    data: values,
                    backgroundColor: data.map(item => colors[item.status]),
                    borderWidth: 3,
                    borderColor: "#ffffff",
                    hoverOffset: 5
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "70%",

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        backgroundColor: "#201d18",
                        padding: 12,

                        callbacks: {
                            label: context =>
                                ` ${context.label}: ${context.parsed}`
                        }
                    }
                }
            }
        });

        // Custom legend
        legendContainer.innerHTML = data.map(item => `
            <div class="status-legend-item">
                <span class="status-legend-name">
                    <span
                        class="status-legend-dot"
                        style="background:${colors[item.status]}">
                    </span>
                    ${escapeHTML(
                        item.status.charAt(0).toUpperCase() +
                        item.status.slice(1)
                    )}
                </span>

                <strong>${Number(item.total) || 0}</strong>
            </div>
        `).join("");
    }

    // Latest five appointments
    function renderRecentAppointments(bookings) {

        if (!bookings.length) {
            recentBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-cell">
                        No appointments have been created yet.
                    </td>
                </tr>
            `;
            return;
        }

        recentBody.innerHTML = bookings.map(booking => {

            const customer = booking.customer || {};
            const salon = booking.salon || {};

            const bookingId = booking._id
                ? String(booking._id).slice(-7).toUpperCase()
                : "N/A";

            const status = getStatusClass(booking.status);

            return `
                <tr>
                    <td>
                        <span class="recent-booking-id">
                            #${escapeHTML(bookingId)}
                        </span>
                    </td>

                    <td>
                        <span class="recent-customer-name">
                            ${escapeHTML(customer.name || "Unknown customer")}
                        </span>
                        <span class="recent-secondary">
                            ${escapeHTML(customer.email || "")}
                        </span>
                    </td>

                    <td>
                        <span class="recent-salon-name">
                            ${escapeHTML(salon.name || "Unknown salon")}
                        </span>
                        <span class="recent-secondary">
                            ${escapeHTML(salon.city || "")}
                        </span>
                    </td>

                    <td>
                        ${escapeHTML(formatDate(booking.appointmentDate))}
                    </td>

                    <td>
                        <span class="recent-amount">
                            ${escapeHTML(formatCurrency(booking.totalPrice))}
                        </span>
                    </td>

                    <td>
                        <span class="status-badge status-${status}">
                            ${escapeHTML(status)}
                        </span>
                    </td>
                </tr>
            `;
        }).join("");
    }

    // Refresh analytics when the dashboard refresh button is clicked
    const refreshButton = document.getElementById("refreshOverview");

    if (refreshButton) {
        refreshButton.addEventListener("click", loadAnalytics);
    }

    // Initial loading
    loadAnalytics();

});
