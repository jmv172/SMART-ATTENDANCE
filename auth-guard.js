
// J-SPARK SMART ATTENDANCE V3
// Dashboard authentication guard

(async function protectDashboard() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        window.location.replace("login.html");
        return;
    }

    // Show authenticated administrator email
    const logoutButton = document.createElement("button");

    logoutButton.textContent = "Logout";
    logoutButton.style.cssText = `
        position: fixed;
        top: 18px;
        right: 20px;
        z-index: 99999;
        padding: 11px 18px;
        background: #dc3545;
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-weight: bold;
    `;

    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "Logging out...";

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Logout failed: " + error.message);
            logoutButton.disabled = false;
            logoutButton.textContent = "Logout";
            return;
        }

        window.location.replace("login.html");
    });

    document.body.appendChild(logoutButton);

    // Load the dashboard application only after authentication
    const appScript = document.createElement("script");
    appScript.src = "script.js";
    appScript.onerror = () => {
        alert("Dashboard script could not be loaded.");
    };

    document.body.appendChild(appScript);
})();
