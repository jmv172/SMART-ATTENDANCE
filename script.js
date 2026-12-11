
/* ============================================
   J-SPARK SMART ATTENDANCE V3
   Functional Frontend Controller
============================================ */

"use strict";

// ============================================
// 1. APPLICATION STATE
// ============================================

const state = {
    schools: [],
    classes: [],
    students: [],
    selectedSchool: "",
    selectedClass: "",
    flaskHost: "",
    authToken: null,
    flaskConnected: false,
    espIP: ""
};

const $ = id => document.getElementById(id);

// ============================================
// 2. BROWSER STORAGE
// ============================================

function loadData() {
    try {
        state.schools = JSON.parse(
            localStorage.getItem("jspark_schools") || "[]"
        );

        state.classes = JSON.parse(
            localStorage.getItem("jspark_classes") || "[]"
        );
    } catch {
        state.schools = [];
        state.classes = [];
    }

    renderSchools();
    renderClasses();
}

function saveData() {
    localStorage.setItem(
        "jspark_schools",
        JSON.stringify(state.schools)
    );

    localStorage.setItem(
        "jspark_classes",
        JSON.stringify(state.classes)
    );
}

// ============================================
// 3. STATUS MESSAGES
// ============================================

function status(element, message, success = false) {
    if (!element) return;

    element.textContent = message;

    element.style.color = success
        ? "#13d89a"
        : "#ffbc57";
}

// ============================================
// 4. SCHOOL MANAGEMENT
// ============================================

function addSchool() {
    const input = $("schoolName");
    const name = input.value.trim();

    if (!name) {
        alert("Please enter the school name.");
        return;
    }

    const exists = state.schools.some(
        school => school.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {
        alert("This school already exists.");
        return;
    }

    const school = {
        id: crypto.randomUUID(),
        name
    };

    state.schools.push(school);
    state.selectedSchool = school.id;

    saveData();

    input.value = "";

    renderSchools();
    renderClasses();
    updateStatistics();

    alert("School added successfully!");
}

function renderSchools() {
    const list = $("schoolList");
    const selector = $("selectedSchool");

    list.replaceChildren();

    selector.replaceChildren();

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select School";

    selector.appendChild(defaultOption);

    state.schools.forEach(school => {

        const option = document.createElement("option");

        option.value = school.id;
        option.textContent = school.name;

        selector.appendChild(option);

        const card = document.createElement("button");

        card.type = "button";
        card.textContent =
            (school.id === state.selectedSchool ? "✓ " : "") +
            school.name;

        card.className = "primary-button";

        card.style.marginBottom = "8px";
        card.style.background =
            school.id === state.selectedSchool
                ? "#087bff"
                : "#19335e";

        card.addEventListener("click", () => {
            selectSchool(school.id);
        });

        list.appendChild(card);
    });

    if (state.schools.length === 0) {
        list.textContent = "No schools registered yet.";
    }

    selector.value = state.selectedSchool;
}

function selectSchool(id) {
    state.selectedSchool = id;
    state.selectedClass = "";

    renderSchools();
    renderClasses();
    updateStudentClassSelector();
    renderStudents();
}

// ============================================
// 5. CLASS MANAGEMENT
// ============================================

function addClass() {
    const name = $("className").value.trim();

    if (!state.selectedSchool) {
        alert("Add and select a school first.");
        return;
    }

    if (!name) {
        alert("Enter a class name.");
        return;
    }

    const exists = state.classes.some(item =>
        item.schoolId === state.selectedSchool &&
        item.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {
        alert("This class already exists in this school.");
        return;
    }

    const newClass = {
        id: crypto.randomUUID(),
        schoolId: state.selectedSchool,
        name
    };

    state.classes.push(newClass);
    state.selectedClass = newClass.id;

    $("className").value = "";

    saveData();

    renderClasses();
    updateStudentClassSelector();

    alert("Class created successfully!");
}

function renderClasses() {
    const list = $("classList");

    list.replaceChildren();

    const classes = state.classes.filter(
        item => item.schoolId === state.selectedSchool
    );

    if (classes.length === 0) {
        list.textContent = "No classes registered yet.";
    }

    classes.forEach(item => {

        const card = document.createElement("button");

        card.type = "button";
        card.textContent =
            (item.id === state.selectedClass ? "✓ " : "") +
            item.name;

        card.className = "primary-button";
        card.style.marginBottom = "8px";

        card.addEventListener("click", () => {
            state.selectedClass = item.id;

            renderClasses();
            updateStudentClassSelector();
            renderStudents();
        });

        list.appendChild(card);
    });
}

// ============================================
// 6. STUDENT CLASS SELECTOR
// ============================================

function createStudentClassSelector() {
    const button = $("addStudent");

    if (!button) return;

    const select = document.createElement("select");

    select.id = "studentClass";
    select.setAttribute("aria-label", "Select student class");

    const label = document.createElement("label");
    label.textContent = "Select Student Class";

    button.parentElement.insertBefore(label, button);
    button.parentElement.insertBefore(select, button);

    select.addEventListener("change", () => {
        state.selectedClass = select.value;
        renderStudents();
    });

    updateStudentClassSelector();
}

function updateStudentClassSelector() {
    const selector = $("studentClass");

    if (!selector) return;

    selector.replaceChildren();

    const classes = state.classes.filter(
        item => item.schoolId === state.selectedSchool
    );

    const option = document.createElement("option");

    option.value = "";
    option.textContent = "Select Class";

    selector.appendChild(option);

    classes.forEach(item => {
        const classOption = document.createElement("option");

        classOption.value = item.id;
        classOption.textContent = item.name;

        selector.appendChild(classOption);
    });

    selector.value = state.selectedClass;
}

// ============================================
// 7. STUDENT REGISTRATION
// ============================================

function addStudent() {
    const name = $("studentName").value.trim();
    const number = $("studentNumber").value.trim();
    const uid = $("studentUID").value.trim().toUpperCase();

    const classId = $("studentClass").value;

    if (!state.selectedSchool) {
        alert("Select a school first.");
        return;
    }

    if (!classId) {
        alert("Select a class first.");
        return;
    }

    if (!name || !number || !uid) {
        alert("Complete all student information.");
        return;
    }

    const duplicate = state.students.some(
        student =>
            student.number.toLowerCase() === number.toLowerCase() ||
            student.uid === uid
    );

    if (duplicate) {
        alert("Student number or RFID UID already exists.");
        return;
    }

    const student = {
        id: crypto.randomUUID(),
        name,
        number,
        uid,
        schoolId: state.selectedSchool,
        classId,
        arrival: "",
        departure: "",
        attendance: "Not verified"
    };

    state.students.push(student);

    $("studentName").value = "";
    $("studentNumber").value = "";
    $("studentUID").value = "";

    renderStudents();
    updateStatistics();

    alert("Student registered successfully!");
}

function renderStudents() {
    const list = $("studentList");

    list.replaceChildren();

    const students = state.students.filter(
        student =>
            student.schoolId === state.selectedSchool &&
            student.classId === state.selectedClass
    );

    if (students.length === 0) {
        list.textContent = "No students in this class yet.";
        return;
    }

    students.forEach(student => {

        const card = document.createElement("div");

        card.style.padding = "14px";
        card.style.marginBottom = "8px";
        card.style.borderRadius = "9px";
        card.style.background = "rgba(0,120,255,0.10)";

        const name = document.createElement("strong");
        name.textContent = student.name;

        const details = document.createElement("p");

        details.textContent =
            "Student No: " + student.number +
            " | RFID: " + student.uid;

        card.appendChild(name);
        card.appendChild(details);

        list.appendChild(card);
    });
}

// ============================================
// 8. CSV IMPORT
// Expected columns:
// full_name,student_number,rfid_uid
// ============================================

function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (char === '"') {
            if (quoted && text[i + 1] === '"') {
                cell += '"';
                i++;
            } else {
                quoted = !quoted;
            }
        } else if (char === "," && !quoted) {
            row.push(cell.trim());
            cell = "";
        } else if (
            (char === "\n" || char === "\r") &&
            !quoted
        ) {
            if (char === "\r" && text[i + 1] === "\n") {
                i++;
            }

            row.push(cell.trim());

            if (row.some(value => value !== "")) {
                rows.push(row);
            }

            row = [];
            cell = "";
        } else {
            cell += char;
        }
    }

    row.push(cell.trim());

    if (row.some(value => value !== "")) {
        rows.push(row);
    }

    return rows;
}

async function importStudents(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!state.selectedSchool || !state.selectedClass) {
        alert("Select a school and class before importing.");
        event.target.value = "";
        return;
    }

    try {
        const content = await file.text();
        const rows = parseCSV(content);

        if (rows.length < 2) {
            throw new Error("CSV file has no student records.");
        }

        const headers = rows[0].map(
            header => header.toLowerCase().trim()
        );

        const nameIndex = headers.indexOf("full_name");
        const numberIndex = headers.indexOf("student_number");
        const uidIndex = headers.indexOf("rfid_uid");

        if (nameIndex < 0 || numberIndex < 0 || uidIndex < 0) {
            throw new Error(
                "Required headers: full_name, student_number, rfid_uid"
            );
        }

        let imported = 0;

        for (const row of rows.slice(1)) {

            const name = row[nameIndex] || "";
            const number = row[numberIndex] || "";
            const uid = (row[uidIndex] || "").toUpperCase();

            if (!name || !number || !uid) continue;

            const duplicate = state.students.some(
                student =>
                    student.number.toLowerCase() === number.toLowerCase() ||
                    student.uid === uid
            );

            if (duplicate) continue;

            state.students.push({
                id: crypto.randomUUID(),
                name,
                number,
                uid,
                schoolId: state.selectedSchool,
                classId: state.selectedClass,
                arrival: "",
                departure: "",
                attendance: "Not verified"
            });

            imported++;
        }

        renderStudents();
        updateStatistics();

        alert(imported + " students imported successfully.");

    } catch (error) {
        alert("Import failed: " + error.message);
    }

    event.target.value = "";
}

// ============================================
// 9. DASHBOARD STATISTICS
// ============================================

function updateStatistics() {
    $("totalStudents").textContent =
        state.students.length;

    // Actual attendance will come from Flask.
    $("presentStudents").textContent = "—";
    $("absentStudents").textContent = "—";

    // A configured device is not necessarily connected.
    $("connectedDevices").textContent = "0";
}

// ============================================
// 10. FLASK SERVER CONNECTION
// ============================================

function validateHost(value) {
    try {
        const url = new URL(value);

        if (!["https:", "http:"].includes(url.protocol)) {
            return null;
        }

        if (
            url.protocol === "http:" &&
            !["localhost", "127.0.0.1"].includes(url.hostname) &&
            !/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(url.hostname)
        ) {
            return null;
        }

        return url.origin;

    } catch {
        return null;
    }
}

async function connectFlask() {
    const host = validateHost($("flaskHost").value.trim());
    const key = $("privateKey").value.trim();

    if (!host) {
        status($("flaskStatus"), "Enter a valid Flask host.");
        return;
    }

    if (!key) {
        status($("flaskStatus"), "Enter your private key.");
        return;
    }

    const button = $("connectFlask");

    button.disabled = true;
    button.textContent = "Checking server...";

    state.flaskConnected = false;
    state.authToken = null;

    try {
        const health = await fetch(host + "/health", {
            method: "GET"
        });

        if (!health.ok) {
            throw new Error("Flask health check failed.");
        }

        const auth = await fetch(
            host + "/api/web/authenticate",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    private_key: key
                })
            }
        );

        const result = await auth.json();

        if (!auth.ok || !result.token) {
            throw new Error(
                result.message || "Authentication failed."
            );
        }

        state.flaskHost = host;
        state.authToken = result.token;
        state.flaskConnected = true;

        status(
            $("flaskStatus"),
            "Flask authenticated successfully.",
            true
        );

        $("deviceOverview").textContent =
            "Flask authenticated";

    } catch (error) {
        status(
            $("flaskStatus"),
            "Connection failed: " + error.message
        );

    } finally {
        // Never retain the private key in the input.
        $("privateKey").value = "";

        button.disabled = false;
        button.textContent = "Test Flask Connection";
    }
}

// ============================================
// 11. ESP8266 CONFIGURATION
// ============================================

function configureESP() {
    const ip = $("espIP").value.trim();
    const name = $("deviceName").value.trim();

    const validIP =
        /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/.test(ip);

    if (!validIP) {
        status($("espStatus"), "Enter a valid IPv4 address.");
        return;
    }

    if (!name) {
        status($("espStatus"), "Enter a device name.");
        return;
    }

    state.espIP = ip;

    status(
        $("espStatus"),
        name + " configured at " + ip +
        ". Hardware connection not yet verified.",
        true
    );

    // Actual device communication will be implemented
    // through the Flask backend and ESP8266 firmware.
}

// ============================================
// 12. STUDENT CSV EXPORT
// ============================================

function exportStudents() {
    if (state.students.length === 0) {
        alert("There are no registered students to export.");
        return;
    }

    const rows = [
        ["full_name", "student_number", "rfid_uid", "class"]
    ];

    state.students.forEach(student => {
        const classItem = state.classes.find(
            item => item.id === student.classId
        );

        rows.push([
            student.name,
            student.number,
            student.uid,
            classItem ? classItem.name : ""
        ]);
    });

    const csv = rows.map(row =>
        row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(",")
    ).join("\r\n");

    const blob = new Blob(
        [csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "jspark-students.csv";
    link.click();

    URL.revokeObjectURL(url);
}

// ============================================
// 13. NAVIGATION
// ============================================

function setupNavigation() {
    document.querySelectorAll(".nav-link").forEach(link => {

        link.addEventListener("click", () => {

            document.querySelectorAll(".nav-link")
                .forEach(item => item.classList.remove("active"));

            link.classList.add("active");
        });

    });
}

// ============================================
// 14. APPLICATION STARTUP
// ============================================

function startApplication() {

    createStudentClassSelector();

    loadData();

    updateStudentClassSelector();

    updateStatistics();

    setupNavigation();

    $("addSchool").addEventListener("click", addSchool);

    $("addClass").addEventListener("click", addClass);

    $("addStudent").addEventListener("click", addStudent);

    $("studentFile").addEventListener("change", importStudents);

    $("connectFlask").addEventListener("click", connectFlask);

    $("connectESP").addEventListener("click", configureESP);

    $("exportReport").textContent = "Export Student CSV";

    $("exportReport").addEventListener("click", exportStudents);

    $("selectedSchool").addEventListener("change", event => {
        selectSchool(event.target.value);
    });

    console.log("J-SPARK SMART ATTENDANCE V3 ready.");
}

document.addEventListener("DOMContentLoaded", startApplication);
