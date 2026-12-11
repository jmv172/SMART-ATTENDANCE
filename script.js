
/* ==========================================
   J-SPARK SMART ATTENDANCE V3
   Main Dashboard Controller
========================================== */

"use strict";

// ------------------------------------------
// APPLICATION STATE
// ------------------------------------------

const appState = {
    flaskHost: "",
    espIP: "",
    authToken: null,
    flaskConnected: false,
    schools: [],
    selectedSchool: null,
    classes: []
};

// ------------------------------------------
// ELEMENTS
// ------------------------------------------

const $ = (id) => document.getElementById(id);

const flaskHostInput = $("flaskHost");
const privateKeyInput = $("privateKey");
const espIPInput = $("espIP");

const flaskStatus = $("flaskStatus");
const espStatus = $("espStatus");

// ------------------------------------------
// STATUS DISPLAY
// ------------------------------------------

function setStatus(element, message, success = false) {
    if (!element) return;

    element.textContent = message;
    element.style.color = success ? "#15803d" : "#b45309";
    element.style.background = success ? "#dcfce7" : "#fef3c7";
}

// ------------------------------------------
// FLASK HOST VALIDATION
// ------------------------------------------

function validateHost(value) {
    try {
        const url = new URL(value);

        if (!["http:", "https:"].includes(url.protocol)) {
            return false;
        }

        if (
            url.protocol === "http:" &&
            !["localhost", "127.0.0.1"].includes(url.hostname) &&
            !/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(url.hostname)
        ) {
            return false;
        }

        return url.origin;
    } catch {
        return false;
    }
}

// ------------------------------------------
// CONNECT FLASK SERVER
// ------------------------------------------

async function connectFlask() {

    const host = validateHost(flaskHostInput.value.trim());
    const privateKey = privateKeyInput.value.trim();

    if (!host) {
        setStatus(flaskStatus, "Enter a valid Flask host address.");
        return;
    }

    if (!privateKey) {
        setStatus(flaskStatus, "Enter your private authentication key.");
        return;
    }

    const button = $("connectFlask");
    button.disabled = true;
    button.textContent = "Connecting...";

    appState.flaskConnected = false;
    appState.authToken = null;

    try {

        // First check whether Flask is reachable.

        const healthResponse = await fetch(
            `${host}/health`,
            { method: "GET" }
        );

        if (!healthResponse.ok) {
            throw new Error("Flask health check failed.");
        }

        // Authenticate with the protected Flask endpoint.
        // This endpoint will be implemented in our Flask backend.

        const authResponse = await fetch(
            `${host}/api/web/authenticate`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    private_key: privateKey
                })
            }
        );

        const result = await authResponse.json();

        if (!authResponse.ok || !result.token) {
            throw new Error(
                result.message || "Authentication failed."
            );
        }

        appState.flaskHost = host;
        appState.authToken = result.token;
        appState.flaskConnected = true;

        setStatus(
            flaskStatus,
            "Flask connected and authenticated!",
            true
        );

        privateKeyInput.value = "";

    } catch (error) {

        appState.flaskConnected = false;
        appState.authToken = null;

        setStatus(
            flaskStatus,
            error.message || "Unable to connect to Flask."
        );

    } finally {

        button.disabled = false;
        button.textContent = "Connect Flask Server";
    }
}

// ------------------------------------------
// CONFIGURE ESP8266
// ------------------------------------------

function connectESP() {

    const ip = espIPInput.value.trim();

    const validIPv4 =
        /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/.test(ip);

    if (!validIPv4) {
        setStatus(espStatus, "Enter a valid NodeMCU IPv4 address.");
        return;
    }

    if (!appState.flaskConnected) {
        setStatus(
            espStatus,
            "Authenticate Flask before configuring the device."
        );
        return;
    }

    appState.espIP = ip;

    setStatus(
        espStatus,
        `ESP8266 IP configured: ${ip}. Device connectivity must still be verified.`,
        true
    );

    // The ESP8266 will communicate with Flask.
    // Entering its IP here does not establish a
    // physical or network connection by itself.
}

// ------------------------------------------
// SCHOOL MANAGEMENT
// ------------------------------------------

function addSchool() {

    const input = $("schoolName");
    const name = input.value.trim();

    if (!name) {
        alert("Please enter a school name.");
        return;
    }

    const school = {
        id: Date.now(),
        name: name
    };

    appState.schools.push(school);

    const list = $("schoolList");
    const item = document.createElement("button");

    item.type = "button";
    item.textContent = name;
    item.style.margin = "8px";
    item.addEventListener("click", () => {
        appState.selectedSchool = school.id;

        document.querySelectorAll("#schoolList button")
            .forEach(button => {
                button.style.background = "#64748b";
            });

        item.style.background = "#2563eb";

        renderClasses();
    });

    list.appendChild(item);

    input.value = "";
}

// ------------------------------------------
// CLASS MANAGEMENT
// ------------------------------------------

function addClass() {

    if (!appState.selectedSchool) {
        alert("Please add and select a school first.");
        return;
    }

    const input = $("className");
    const name = input.value.trim();

    if (!name) {
        alert("Please enter a class name.");
        return;
    }

    const alreadyExists = appState.classes.some(
        item =>
            item.schoolId === appState.selectedSchool &&
            item.name.toLowerCase() === name.toLowerCase()
    );

    if (alreadyExists) {
        alert("This class already exists in the selected school.");
        return;
    }

    appState.classes.push({
        id: Date.now(),
        schoolId: appState.selectedSchool,
        name: name
    });

    input.value = "";

    renderClasses();
}

// ------------------------------------------
// DISPLAY CLASSES
// ------------------------------------------

function renderClasses() {

    const list = $("classList");
    list.replaceChildren();

    const classes = appState.classes.filter(
        item => item.schoolId === appState.selectedSchool
    );

    if (classes.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No classes added yet.";
        list.appendChild(message);
        return;
    }

    classes.forEach(item => {

        const card = document.createElement("div");

        card.textContent = item.name;
        card.style.padding = "12px";
        card.style.marginTop = "10px";
        card.style.background = "#eff6ff";
        card.style.borderRadius = "8px";

        list.appendChild(card);
    });
}

// ------------------------------------------
// EVENT LISTENERS
// ------------------------------------------

$("connectFlask").addEventListener(
    "click",
    connectFlask
);

$("connectESP").addEventListener(
    "click",
    connectESP
);

$("addSchool").addEventListener(
    "click",
    addSchool
);

$("addClass").addEventListener(
    "click",
    addClass
);

// ------------------------------------------
// INITIALIZATION
// ------------------------------------------

console.log(
    "J-SPARK SMART ATTENDANCE V3 initialized."
);
