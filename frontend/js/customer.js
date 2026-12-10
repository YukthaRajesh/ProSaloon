
async function loadSalons() {
    const salonList = document.getElementById("salonList");
    const count = document.getElementById("salonCount");

    const search = document.getElementById("searchName").value.trim();
    const city = document.getElementById("searchCity").value.trim();

    salonList.innerHTML = "<p>Loading salons...</p>";

    try {
        const params = new URLSearchParams();

        if (search) params.append("search", search);
        if (city) params.append("city", city);

        const response = await fetch(`/api/salons?${params.toString()}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load salons.");
        }

        count.textContent = `${data.salons.length} salons found`;

        if (!data.salons.length) {
            salonList.innerHTML = "<p>No salons found. Try a different search.</p>";
            return;
        }

        salonList.innerHTML = data.salons.map((salon, index) => {
            const prices = (salon.services || [])
                .map(service => Number(service.price))
                .filter(price => Number.isFinite(price));

            const startingPrice = prices.length
                ? Math.min(...prices)
                : null;

            return `
                <article class="salon-card">

                    <div class="salon-card-banner">
                        ${escapeHTML(salon.name.charAt(0).toUpperCase())}
                    </div>

                    <div class="salon-card-content">

                        <h3>${escapeHTML(salon.name)}</h3>

                        <p>${escapeHTML(salon.description || "Professional salon and beauty services.")}</p>

                        <p><strong>Location:</strong>
                            ${escapeHTML(salon.address)}, ${escapeHTML(salon.city)}
                        </p>

                        <div class="salon-meta">
                            <span>${(salon.services || []).length} Services</span>
                            <span>${startingPrice === null ? "Price on request" : "From ₹" + startingPrice}</span>
                        </div>

                        <button type="button" onclick="viewSalon('${salon._id}')">
                            VIEW SERVICES
                        </button>

                    </div>
                </article>
            `;
        }).join("");

    } catch (error) {
        salonList.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
        count.textContent = "";
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function viewSalon(id) {
    window.location.href =
        `/pages/customer/salon-details.html?id=${encodeURIComponent(id)}`;
}

document.addEventListener("DOMContentLoaded", loadSalons);
