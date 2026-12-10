
const API_URL = "/api/auth";

// Display messages safely
function showMessage(element, message, success = false) {
    if (!element) return;

    element.textContent = message;
    element.style.color = success ? "green" : "red";
}

// CUSTOMER / SALON OWNER REGISTRATION
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const password = document.getElementById("password").value;
        const role = document.getElementById("role").value;

        const message = document.getElementById("message");
        const button = registerForm.querySelector('button[type="submit"]');

        if (!name || !email || !phone || !password) {
            showMessage(message, "Please fill in all fields.");
            return;
        }

        if (password.length < 8) {
            showMessage(message, "Password must contain at least 8 characters.");
            return;
        }

        if (!/^[0-9]{10}$/.test(phone)) {
            showMessage(message, "Enter a valid 10-digit phone number.");
            return;
        }

        button.disabled = true;
        button.textContent = "Creating Account...";

        try {
            const response = await fetch(`${API_URL}/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    phone,
                    password,
                    role
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Registration failed.");
            }

            showMessage(
                message,
                "Account created successfully! Redirecting to login...",
                true
            );

            registerForm.reset();

            setTimeout(() => {
                window.location.href = "/pages/auth/login.html";
            }, 1500);

        } catch (error) {
            showMessage(message, error.message);
        } finally {
            button.disabled = false;
            button.textContent = "Create Account";
        }
    });
}

// CUSTOMER / SALON OWNER LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const message = document.getElementById("message");
        const button = loginForm.querySelector('button[type="submit"]');

        button.disabled = true;
        button.textContent = "Logging in...";

        try {
            const response = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Login failed.");
            }

            sessionStorage.setItem("token", data.token);
            sessionStorage.setItem("user", JSON.stringify(data.user));

            showMessage(message, "Login successful!", true);

            const role = data.user.role;

            const pages = {
                customer: "/pages/customer/dashboard.html",
                salon_owner: "/pages/owner/dashboard.html",
                admin: "/pages/admin/dashboard.html"
            };

            setTimeout(() => {
                window.location.href = pages[role] || "/";
            }, 700);

        } catch (error) {
            showMessage(message, error.message);
        } finally {
            button.disabled = false;
            button.textContent = "LOGIN TO ACCOUNT";
        }
    });
}
