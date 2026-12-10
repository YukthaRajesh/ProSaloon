
console.log("Welcome to ProSaloon!");

async function checkServer() {
    try {
        const response = await fetch("/api/health");
        const data = await response.json();

        console.log(data.message);
    } catch (error) {
        console.error("Server connection error:", error);
    }
}

checkServer();