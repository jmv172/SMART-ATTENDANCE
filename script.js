
/* ==========================================
   J-SPARK SMART ATTENDANCE V3
   SUPABASE DATABASE APPLICATION
========================================== */

const state = {
    user: null,
    schools: [],
    classes: [],
    students: [],
    selectedSchoolId: "",
    selectedClassId: ""
};

const $ = (id) => document.getElementById(id);

function showMessage(message) {
    alert(message);
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
}

/* ==========================================
   AUTHENTICATION
========================================== */

async function initializeApp() {
    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        window.location.replace("login.html");
        return;
    }

    state.user = data.user;

    await loadSchools();
    await loadStatistics();
    updateSystemStatus();
}

/* ==========================================
   SCHOOL MANAGEMENT
========================================== */

async function loadSchools() {
    const { data, error } = await supabaseClient
        .from("schools")
        .select("*")
        .order("created_at", { ascending: true });

    if (error) {
        showMessage("Could not load schools: " + error.message);
        return;
    }

    state.schools = data || [];

    const schoolSelect = $("selectedSchool");

    if (schoolSelect) {
        schoolSelect.innerHTML =
            '<option value="">Select a school</option>';

        state.schools.forEach((school) => {
            const option = document.createElement("option");
            option.value = school.id;
            option.textContent = school.school_name;
            schoolSelect.appendChild(option);
        });
    }

    renderSchools();
    await loadClasses();
}

function renderSchools() {
    const container = $("schoolList");
    if (!container) return;

    container.innerHTML = "";

    if (!state.schools.length) {
        container.textContent = "No schools added yet.";
        return;
    }

    state.schools.forEach((school) => {
        const item = document.createElement("div");
        item.className = "school-item";
        item.innerHTML = `
            <strong>${escapeHTML(school.school_name)}</strong>
            <button type="button" data-school-id="${school.id}">
                Select
            </button>
        `;

        item.querySelector("button").addEventListener("click", async () => {
            state.selectedSchoolId = school.id;

            if ($("selectedSchool")) {
                $("selectedSchool").value = school.id;
            }

            await loadClasses();
        });

        container.appendChild(item);
    });
}

async function addSchool() {
    const name = $("schoolName")?.value.trim();

    if (!name) {
        showMessage("Enter the school name.");
        return;
    }

    const { error } = await supabaseClient
        .from("schools")
        .insert({
            school_name: name,
            owner_id: state.user.id
        });

    if (error) {
        showMessage("School could not be saved: " + error.message);
        return;
    }

    $("schoolName").value = "";
    await loadSchools();
    await loadStatistics();

    showMessage("School saved successfully!");
}

/* ==========================================
   CLASS MANAGEMENT
========================================== */

async function loadClasses() {
    const schoolSelect = $("selectedSchool");

    if (schoolSelect?.value) {
        state.selectedSchoolId = schoolSelect.value;
    }

    const schoolId = state.selectedSchoolId;

    state.classes = [];
    state.selectedClassId = "";

    if (!schoolId) {
        renderClasses();
        renderStudents([]);
        updateClassSelector();
        return;
    }

    const { data, error } = await supabaseClient
        .from("classes")
        .select("*")
        .eq("school_id", schoolId)
        .order("created_at", { ascending: true });

    if (error) {
        showMessage("Could not load classes: " + error.message);
        return;
    }

    state.classes = data || [];

    renderClasses();
    updateClassSelector();
    renderStudents([]);
}

function renderClasses() {
    const container = $("classList");
    if (!container) return;

    container.innerHTML = "";

    if (!state.classes.length) {
        container.textContent = "No classes available.";
        return;
    }

    state.classes.forEach((classItem) => {
        const item = document.createElement("div");
        item.className = "class-item";

        item.innerHTML = `
            <strong>${escapeHTML(classItem.class_name)}</strong>
            <button type="button" data-class-id="${classItem.id}">
                Open Class
            </button>
        `;

        item.querySelector("button").addEventListener("click", async () => {
            state.selectedClassId = classItem.id;
            updateClassSelector();
            await loadStudents();
        });

        container.appendChild(item);
    });
}

async function addClass() {
    const name = $("className")?.value.trim();
    const schoolId = $("selectedSchool")?.value;

    if (!schoolId) {
        showMessage("Select a school first.");
        return;
    }

    if (!name) {
        showMessage("Enter the class name.");
        return;
    }

    const { error } = await supabaseClient
        .from("classes")
        .insert({
            school_id: schoolId,
            class_name: name
        });

    if (error) {
        showMessage("Class could not be saved: " + error.message);
        return;
    }

    $("className").value = "";
    state.selectedSchoolId = schoolId;

    await loadClasses();
    await loadStatistics();

    showMessage("Class saved successfully!");
}

/* ==========================================
   STUDENT CLASS SELECTOR
========================================== */

function createStudentClassSelector() {
    if ($("studentClass")) return;

    const studentName = $("studentName");
    const addButton = $("addStudent");

    if (!studentName || !addButton) return;

    const label = document.createElement("label");
    label.htmlFor = "studentClass";
    label.textContent = "Select student class";

    const select = document.createElement("select");
    select.id = "studentClass";
    select.innerHTML = '<option value="">Select a class</option>';

    studentName.parentNode.insertBefore(label, studentName);
    studentName.parentNode.insertBefore(select, studentName);

    // Keep the selector near the student registration fields.
    select.style.display = "block";
    select.style.width = "100%";
    select.style.marginBottom = "12px";
    select.style.padding = "10px";
}

function updateClassSelector() {
    const select = $("studentClass");
    if (!select) return;

    select.innerHTML = '<option value="">Select a class</option>';

    state.classes.forEach((classItem) => {
        const option = document.createElement("option");
        option.value = classItem.id;
        option.textContent = classItem.class_name;
        select.appendChild(option);
    });

    if (state.selectedClassId) {
        select.value = state.selectedClassId;
    }
}

/* ==========================================
   STUDENT MANAGEMENT
========================================== */

async function loadStudents() {
    const classId = $("studentClass")?.value || state.selectedClassId;

    if (!classId) {
        renderStudents([]);
        return;
    }

    state.selectedClassId = classId;

    const { data, error } = await supabaseClient
        .from("students")
        .select("*")
        .eq("class_id", classId)
        .order("full_name", { ascending: true });

    if (error) {
        showMessage("Could not load students: " + error.message);
        return;
    }

    state.students = data || [];

    renderStudents(state.students);
    await loadStatistics();
}

function renderStudents(students) {
    const container = $("studentList");
    if (!container) return;

    container.innerHTML = "";

    if (!students.length) {
        container.textContent = "No students registered in this class.";
        return;
    }

    students.forEach((student) => {
        const item = document.createElement("div");
        item.className = "student-item";

        item.innerHTML = `
            <strong>${escapeHTML(student.full_name)}</strong>
            <span>Student No: ${escapeHTML(student.student_number)}</span>
            <span>RFID: ${escapeHTML(student.rfid_uid)}</span>
        `;

        container.appendChild(item);
    });
}

async function addStudent() {
    const fullName = $("studentName")?.value.trim();
    const studentNumber = $("studentNumber")?.value.trim();
    const rfidUID = $("studentUID")?.value.trim();
    const classId = $("studentClass")?.value;

    if (!fullName || !studentNumber || !rfidUID || !classId) {
        showMessage("Complete all student fields and select a class.");
        return;
    }

    const { error } = await supabaseClient
        .from("students")
        .insert({
            class_id: classId,
            full_name: fullName,
            student_number: studentNumber,
            rfid_uid: rfidUID
        });

    if (error) {
        showMessage("Student could not be saved: " + error.message);
        return;
    }

    $("studentName").value = "";
    $("studentNumber").value = "";
    $("studentUID").value = "";

    state.selectedClassId = classId;

    await loadStudents();
    await loadStatistics();

    showMessage("Student registered successfully!");
}

/* ==========================================
   CSV STUDENT IMPORT
   Required headers:
   full_name,student_number,rfid_uid
========================================== */

async function importStudents(event) {
    const file = event.target.files?.[0];
    const classId = $("studentClass")?.value;

    if (!file) return;

    if (!classId) {
        showMessage("Select a class before importing students.");
        event.target.value = "";
        return;
    }

    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(line => line.trim());

    if (lines.length < 2) {
        showMessage("CSV file has no student records.");
        event.target.value = "";
        return;
    }

    const headers = lines[0].split(",").map(h =>
        h.trim().toLowerCase()
    );

    const nameIndex = headers.indexOf("full_name");
    const numberIndex = headers.indexOf("student_number");
    const uidIndex = headers.indexOf("rfid_uid");

    if ([nameIndex, numberIndex, uidIndex].includes(-1)) {
        showMessage(
            "CSV needs these headers: full_name,student_number,rfid_uid"
        );
        event.target.value = "";
        return;
    }

    const rows = lines.slice(1).map(line => {
        const columns = line.split(",");

        return {
            class_id: classId,
            full_name: columns[nameIndex]?.trim(),
            student_number: columns[numberIndex]?.trim(),
            rfid_uid: columns[uidIndex]?.trim()
        };
    }).filter(row =>
        row.full_name && row.student_number && row.rfid_uid
    );

    if (!rows.length) {
        showMessage("No valid student rows were found.");
        event.target.value = "";
        return;
    }

    const { error } = await supabaseClient
        .from("students")
        .insert(rows);

    if (error) {
        showMessage("Import failed: " + error.message);
    } else {
        showMessage(rows.length + " students imported successfully.");
        await loadStudents();
    }

    event.target.value = "";
}

/* ==========================================
   DASHBOARD STATISTICS
========================================== */

async function loadStatistics() {
    const { count, error } = await supabaseClient
        .from("students")
        .select("*", { count: "exact", head: true });

    if (!error) {
        setText("totalStudents", count ?? 0);
    }

    // Attendance totals will be connected when scan APIs are ready.
    setText("presentStudents", "—");
    setText("absentStudents", "—");
    setText("connectedDevices", "0");
}

function updateSystemStatus() {
    setText("systemStatus", "Authenticated");
    setText("flaskStatus", "Backend not connected");
    setText("espStatus", "Hardware not verified");
}

/* ==========================================
   DEVICE CONFIGURATION
   This saves no device connection yet.
========================================== */

function configureESP() {
    const ip = $("espIP")?.value.trim();
    const name = $("deviceName")?.value.trim();

    const validIP = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/.test(ip);

    if (!validIP || !name) {
        showMessage("Enter a valid ESP8266 IP address and device name.");
        return;
    }

    showMessage(
        "Device details accepted. The ESP8266 has not been connected or verified yet."
    );
}

/* ==========================================
   EXPORT STUDENT LIST
========================================== */

function exportStudents() {
    const rows = [
        ["Full Name", "Student Number", "RFID UID"],
        ...state.students.map(student => [
            student.full_name,
            student.student_number,
            student.rfid_uid
        ])
    ];

    if (rows.length === 1) {
        showMessage("There are no students to export.");
        return;
    }

    const csv = rows.map(row =>
        row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(",")
    ).join("\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "JSPARK-students.csv";
    link.click();

    URL.revokeObjectURL(url);
}

/* ==========================================
   EVENT LISTENERS
========================================== */

document.addEventListener("DOMContentLoaded", async () => {
    createStudentClassSelector();

    $("addSchool")?.addEventListener("click", addSchool);
    $("addClass")?.addEventListener("click", addClass);
    $("addStudent")?.addEventListener("click", addStudent);

    $("selectedSchool")?.addEventListener("change", async (event) => {
        state.selectedSchoolId = event.target.value;
        await loadClasses();
    });

    $("studentClass")?.addEventListener("change", loadStudents);

    $("studentFile")?.addEventListener("change", importStudents);

    $("connectESP")?.addEventListener("click", configureESP);

    $("exportReport")?.addEventListener("click", exportStudents);

    await initializeApp();
});
