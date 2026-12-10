
const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

if (!token || !user) {
    window.location.replace("/pages/auth/login.html");
}

function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.location.replace("/pages/auth/login.html");
}