
const API_BASE_URL = window.JSPARK_API_URL || "";

const sections = document.querySelectorAll(".section");
const navLinks = document.querySelectorAll(".nav-link");

function showSection(sectionId) {
    sections.forEach(section => {
        section.classList.toggle("active", section.id === sectionId);
    });

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.section === sectionId
        );
    });
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        const sectionId = link.dataset.section;
        if (sectionId) showSection(sectionId);
    });
});

async function apiRequest(path, options = {}) {
    if (!API_BASE_URL) {
        throw new Error("Backend URL has not been configured yet.");
    }

    const { data: { session } } = await window.supabaseClient.auth.getSession();

    if (!session) {
        window.location.href = "login.html";
        throw new Error("Please log in again.");
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.access_token}`,
            ...(options.headers || {})
        }
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.error || "Request failed.");
    }

    return result;
}

function showMessage(message, isError = false) {
    let element = document.getElementById("app-message");

    if (!element) {
        element = document.createElement("div");
        element.id = "app-message";
        element.style.cssText = `
            position:fixed;
            right:20px;
            bottom:20px;
            padding:14px 20px;
            border-radius:10px;
            z-index:9999;
            color:white;
            background:${isError ? "#a72c49" : "#147b61"};
            box-shadow:0 5px 25px #0005;
        `;
        document.body.appendChild(element);
    }

    element.textContent = message;
    element.style.background = isError ? "#a72c49" : "#147b61";
    element.style.display = "block";

    setTimeout(() => {
        element.style.display = "none";
    }, 4000);
}

function getValue(id) {
    return document.getElementById(id)?.value.trim() || "";
}

async function loadDashboard() {
    try {
        const data = await apiRequest("/api/dashboard");

        document.getElementById("total-schools").textContent =
            data.schools ?? 0;

        document.getElementById("total-classes").textContent =
            data.classes ?? 0;

        document.getElementById("total-students").textContent =
            data.students ?? 0;

        document.getElementById("today-present").textContent =
            data.present_today ?? 0;

    } catch (error) {
        showMessage(error.message, true);
    }
}

async function addSchool(event) {
    event.preventDefault();

    const schoolName = getValue("school-name");

    if (!schoolName) {
        showMessage("Enter the school name.", true);
        return;
    }

    try {
        await apiRequest("/api/schools", {
            method: "POST",
            body: JSON.stringify({ school_name: schoolName })
        });

        event.target.reset();
        showMessage("School added successfully.");
        await loadSchools();
        await loadDashboard();

    } catch (error) {
        showMessage(error.message, true);
    }
}

async function loadSchools() {
    try {
        const result = await apiRequest("/api/schools");
        const select = document.getElementById("class-school");

        if (select) {
            select.innerHTML = '<option value="">Select school</option>';

            result.schools.forEach(school => {
                const option = document.createElement("option");
                option.value = school.id;
                option.textContent = school.school_name;
                select.appendChild(option);
            });
        }

    } catch (error) {
        showMessage(error.message, true);
    }
}

async function addClass(event) {
    event.preventDefault();

    const schoolId = getValue("class-school");
    const className = getValue("class-name");

    if (!schoolId || !className) {
        showMessage("Select a school and enter a class name.", true);
        return;
    }

    try {
        await apiRequest("/api/classes", {
            method: "POST",
            body: JSON.stringify({
                school_id: schoolId,
                class_name: className
            })
        });

        event.target.reset();
        showMessage("Class added successfully.");
        await loadClasses();
        await loadDashboard();

    } catch (error) {
        showMessage(error.message, true);
    }
}

async function loadClasses() {
    try {
        const result = await apiRequest("/api/classes");
        const select = document.getElementById("student-class");

        if (select) {
            select.innerHTML = '<option value="">Select class</option>';

            result.classes.forEach(item => {
                const option = document.createElement("option");
                option.value = item.id;
                option.textContent = item.class_name;
                select.appendChild(option);
            });
        }

    } catch (error) {
        showMessage(error.message, true);
    }
}

async function addStudent(event) {
    event.preventDefault();

    const classId = getValue("student-class");
    const studentNumber = getValue("student-number");
    const fullName = getValue("student-name");
    const rfidUid = getValue("student-rfid");

    if (!classId || !studentNumber || !fullName) {
        showMessage("Complete the required student fields.", true);
        return;
    }

    try {
        await apiRequest("/api/students", {
            method: "POST",
            body: JSON.stringify({
                class_id: classId,
                student_number: studentNumber,
                full_name: fullName,
                rfid_uid: rfidUid || null
            })
        });

        event.target.reset();
        showMessage("Student added successfully.");
        await loadStudents();
        await loadDashboard();

    } catch (error) {
        showMessage(error.message, true);
    }
}

async function loadStudents() {
    try {
        const result = await apiRequest("/api/students");
        const body = document.getElementById("students-table-body");

        if (!body) return;

        body.replaceChildren();

        result.students.forEach(student => {
            const row = document.createElement("tr");

            [
                student.student_number,
                student.full_name,
                student.class_name || "—",
                student.rfid_uid || "Not assigned"
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "—";
                row.appendChild(cell);
            });

            body.appendChild(row);
        });

    } catch (error) {
        showMessage(error.message, true);
    }
}

async function loadAttendance() {
    try {
        const result = await apiRequest("/api/attendance");
        const body = document.getElementById("attendance-table-body");

        if (!body) return;

        body.replaceChildren();

        result.attendance.forEach(record => {
            const row = document.createElement("tr");

            const values = [
                record.student_name,
                record.student_number,
                record.attendance_date,
                record.arrival_at || "Not recorded",
                record.departure_at || "Not recorded"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "—";
                row.appendChild(cell);
            });

            body.appendChild(row);
        });

    } catch (error) {
        showMessage(error.message, true);
    }
}

async function connectDevice(event) {
    event.preventDefault();

    const deviceName = getValue("device-name");
    const espIp = getValue("esp-ip");

    if (!deviceName || !espIp) {
        showMessage("Enter the device name and IP address.", true);
        return;
    }

    try {
        const result = await apiRequest("/api/devices", {
            method: "POST",
            body: JSON.stringify({
                device_name: deviceName,
                esp_ip: espIp
            })
        });

        event.target.reset();

        showMessage(
            result.device_key
                ? `Device registered. Save its key securely now: ${result.device_key}`
                : "Device registered successfully."
        );

        await loadDevices();

    } catch (error) {
        showMessage(error.message, true);
    }
}

async function loadDevices() {
    try {
        const result = await apiRequest("/api/devices");
        const body = document.getElementById("devices-table-body");

        if (!body) return;

        body.replaceChildren();

        result.devices.forEach(device => {
            const row = document.createElement("tr");

            [
                device.device_name,
                device.esp_ip || "Not configured",
                device.is_active ? "Active" : "Inactive"
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            body.appendChild(row);
        });

    } catch (error) {
        showMessage(error.message, true);
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    document.getElementById("school-form")
        ?.addEventListener("submit", addSchool);

    document.getElementById("class-form")
        ?.addEventListener("submit", addClass);

    document.getElementById("student-form")
        ?.addEventListener("submit", addStudent);

    document.getElementById("device-form")
        ?.addEventListener("submit", connectDevice);

    await loadDashboard();
    await loadSchools();
    await loadClasses();
    await loadStudents();
    await loadAttendance();
    await loadDevices();
});
