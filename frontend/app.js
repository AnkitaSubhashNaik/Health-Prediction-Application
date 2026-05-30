/* ==========================================================================
   HealthPredict AI Frontend Application Core
   ========================================================================== */

const API_BASE_URL = window.location.origin;

// Application State
let patientsState = [];
let editPatientId = null;

// DOM Elements
const patientGrid = document.getElementById("patient-grid");
const emptyState = document.getElementById("empty-state");
const dashboardLoader = document.getElementById("dashboard-loader");
const searchInput = document.getElementById("search-input");
const btnAddPatient = document.getElementById("btn-add-patient");
const btnAddEmpty = document.querySelector(".btn-add-empty");

// Modals
const formModal = document.getElementById("form-modal");
const btnCloseModal = document.getElementById("btn-close-modal");
const btnCancelModal = document.getElementById("btn-cancel-modal");
const modalTitle = document.getElementById("modal-title");

const remarksModal = document.getElementById("remarks-modal");
const btnCloseRemarks = document.getElementById("btn-close-remarks");
const btnCloseRemarksFooter = document.getElementById("btn-close-remarks-footer");

// Form Elements
const patientForm = document.getElementById("patient-form");
const formIdInput = document.getElementById("form-patient-id");
const formName = document.getElementById("form-name");
const formDob = document.getElementById("form-dob");
const formEmail = document.getElementById("form-email");
const formGlucose = document.getElementById("form-glucose");
const formHaemoglobin = document.getElementById("form-haemoglobin");
const formCholesterol = document.getElementById("form-cholesterol");
const btnSubmitForm = document.getElementById("btn-submit-form");

// Toast Container
const toastContainer = document.getElementById("toast-container");

/* ==========================================================================
   Initialization and Event Listeners
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    fetchPatients();

    // Event listeners
    btnAddPatient.addEventListener("click", () => openFormModal());
    if (btnAddEmpty) btnAddEmpty.addEventListener("click", () => openFormModal());
    btnCloseModal.addEventListener("click", closeFormModal);
    btnCancelModal.addEventListener("click", closeFormModal);
    
    btnCloseRemarks.addEventListener("click", closeRemarksModal);
    btnCloseRemarksFooter.addEventListener("click", closeRemarksModal);

    patientForm.addEventListener("submit", handleFormSubmit);
    searchInput.addEventListener("input", debounce(handleSearch, 300));
    
    // Real-time validations
    formName.addEventListener("input", () => validateField(formName, "error-name", validateName));
    formDob.addEventListener("input", () => validateField(formDob, "error-dob", validateDob));
    formEmail.addEventListener("input", () => validateField(formEmail, "error-email", validateEmail));
    formGlucose.addEventListener("input", () => validateField(formGlucose, "error-glucose", (v) => validateNumeric(v, 1, 1000, "Glucose")));
    formHaemoglobin.addEventListener("input", () => validateField(formHaemoglobin, "error-haemoglobin", (v) => validateNumeric(v, 1, 30, "Haemoglobin")));
    formCholesterol.addEventListener("input", () => validateField(formCholesterol, "error-cholesterol", (v) => validateNumeric(v, 1, 1000, "Cholesterol")));
});

/* ==========================================================================
   CRUD: Read / Fetch Operations
   ========================================================================== */

async function fetchPatients(query = "") {
    showLoader(true);
    try {
        const url = query 
            ? `${API_BASE_URL}/api/patients?search=${encodeURIComponent(query)}`
            : `${API_BASE_URL}/api/patients`;
            
        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to load records.");
        
        patientsState = await response.json();
        renderPatientDashboard(patientsState);
        updateStatistics(patientsState);
    } catch (error) {
        console.error("Fetch error:", error);
        showToast(error.message || "Unable to fetch data from server.", "error");
    } finally {
        showLoader(false);
    }
}

function renderPatientDashboard(patients) {
    patientGrid.innerHTML = "";
    
    if (patients.length === 0) {
        emptyState.classList.remove("hidden");
        patientGrid.classList.add("hidden");
        return;
    }
    
    emptyState.classList.add("hidden");
    patientGrid.classList.remove("hidden");
    
    patients.forEach(patient => {
        const card = createPatientCardElement(patient);
        patientGrid.appendChild(card);
    });
}

/* ==========================================================================
   Component Creation & Gauge Calculators
   ========================================================================== */

function createPatientCardElement(patient) {
    const card = document.createElement("div");
    
    // Determine overall risk class based on remarks contents or thresholds
    const risk = determineRiskLevel(patient);
    card.className = `patient-card risk-${risk}`;
    
    // Format age
    const age = calculateAge(patient.dob);
    const dobFormatted = formatDate(patient.dob);
    
    // Initials for avatar
    const initials = patient.full_name
        .split(" ")
        .map(n => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
        
    // 1. Glucose Gauge (Range 40 to 200)
    const glucosePct = Math.max(0, Math.min(100, ((patient.glucose - 40) / 160) * 100));
    const glucoseClass = patient.glucose < 70 ? "yellow" : (patient.glucose <= 100 ? "green" : (patient.glucose <= 125 ? "yellow" : "red"));
    const glucoseStatus = patient.glucose < 70 ? "Low" : (patient.glucose <= 100 ? "Normal" : (patient.glucose <= 125 ? "Borderline" : "High"));

    // 2. Haemoglobin Gauge (Range 5 to 20)
    const haemoglobinPct = Math.max(0, Math.min(100, ((patient.haemoglobin - 5) / 15) * 100));
    const haemoglobinClass = patient.haemoglobin < 12 ? "red" : (patient.haemoglobin <= 17.5 ? "green" : "yellow");
    const haemoglobinStatus = patient.haemoglobin < 12 ? "Low (Anemic)" : (patient.haemoglobin <= 17.5 ? "Normal" : "High");

    // 3. Cholesterol Gauge (Range 100 to 300)
    const cholesterolPct = Math.max(0, Math.min(100, ((patient.cholesterol - 100) / 200) * 100));
    const cholesterolClass = patient.cholesterol < 200 ? "green" : (patient.cholesterol < 240 ? "yellow" : "red");
    const cholesterolStatus = patient.cholesterol < 200 ? "Optimal" : (patient.cholesterol < 240 ? "Borderline" : "High");

    card.innerHTML = `
        <div class="card-header">
            <div class="patient-avatar">${initials}</div>
            <div class="patient-info">
                <div class="patient-name" title="${patient.full_name}">${patient.full_name}</div>
                <div class="patient-meta">
                    <span>Age: ${age} years (${dobFormatted})</span>
                    <span>${patient.email}</span>
                </div>
            </div>
        </div>
        
        <div class="card-metrics">
            <div class="metric-row">
                <div class="metric-header">
                    <span class="metric-name">Glucose</span>
                    <span class="metric-value ${glucoseClass}">${patient.glucose} mg/dL (${glucoseStatus})</span>
                </div>
                <div class="gauge-track">
                    <div class="gauge-fill ${glucoseClass}" style="width: ${glucosePct}%"></div>
                </div>
            </div>
            
            <div class="metric-row">
                <div class="metric-header">
                    <span class="metric-name">Haemoglobin</span>
                    <span class="metric-value ${haemoglobinClass}">${patient.haemoglobin} g/dL (${haemoglobinStatus})</span>
                </div>
                <div class="gauge-track">
                    <div class="gauge-fill ${haemoglobinClass}" style="width: ${haemoglobinPct}%"></div>
                </div>
            </div>
            
            <div class="metric-row">
                <div class="metric-header">
                    <span class="metric-name">Cholesterol</span>
                    <span class="metric-value ${cholesterolClass}">${patient.cholesterol} mg/dL (${cholesterolStatus})</span>
                </div>
                <div class="gauge-track">
                    <div class="gauge-fill ${cholesterolClass}" style="width: ${cholesterolPct}%"></div>
                </div>
            </div>
        </div>
        
        <div class="card-actions">
            <button class="btn btn-secondary btn-view-report" onclick="showAIReport(${patient.id})">
                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" style="margin-right: 4px; vertical-align: middle;">
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle>
                </svg>
                AI Remarks
            </button>
            <div class="card-actions-right">
                <button class="btn-icon-only btn-edit" title="Edit Patient" onclick="openFormModal(${patient.id})">
                    <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                </button>
                <button class="btn-icon-only btn-delete" title="Delete Patient" onclick="confirmDeletePatient(${patient.id})">
                    <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none">
                        <polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;
    
    return card;
}

function determineRiskLevel(patient) {
    if (patient.remarks && patient.remarks.includes("High Risk")) return "high";
    if (patient.remarks && patient.remarks.includes("Moderate Risk")) return "moderate";
    
    // Double check numeric thresholds as a safety backup
    if (patient.glucose >= 126 || patient.haemoglobin < 8.0 || patient.cholesterol >= 240) {
        return "high";
    }
    if (patient.glucose > 100 || patient.haemoglobin < 12.0 || patient.cholesterol >= 200 || patient.glucose < 70) {
        return "moderate";
    }
    return "low";
}

/* ==========================================================================
   CRUD: Create & Update Form Operations
   ========================================================================== */

async function handleFormSubmit(e) {
    e.preventDefault();
    
    // Trigger all validations
    const isNameValid = validateField(formName, "error-name", validateName);
    const isDobValid = validateField(formDob, "error-dob", validateDob);
    const isEmailValid = validateField(formEmail, "error-email", validateEmail);
    const isGlucoseValid = validateField(formGlucose, "error-glucose", (v) => validateNumeric(v, 1, 1000, "Glucose"));
    const isHaemoglobinValid = validateField(formHaemoglobin, "error-haemoglobin", (v) => validateNumeric(v, 1, 30, "Haemoglobin"));
    const isCholesterolValid = validateField(formCholesterol, "error-cholesterol", (v) => validateNumeric(v, 1, 1000, "Cholesterol"));
    
    if (!isNameValid || !isDobValid || !isEmailValid || !isGlucoseValid || !isHaemoglobinValid || !isCholesterolValid) {
        showToast("Please correct invalid form inputs before saving.", "warning");
        return;
    }
    
    const payload = {
        full_name: formName.value.trim(),
        email: formEmail.value.trim(),
        dob: formDob.value,
        glucose: parseFloat(formGlucose.value),
        haemoglobin: parseFloat(formHaemoglobin.value),
        cholesterol: parseFloat(formCholesterol.value)
    };
    
    setSubmitLoading(true);
    
    try {
        let response;
        if (editPatientId) {
            // Update mode
            response = await fetch(`${API_BASE_URL}/api/patients/${editPatientId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        } else {
            // Create mode
            response = await fetch(`${API_BASE_URL}/api/patients`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        }
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.detail || "Server failed to process patient record.");
        }
        
        showToast(
            editPatientId ? "Patient record updated successfully!" : "Patient record created successfully!", 
            "success"
        );
        
        closeFormModal();
        fetchPatients(searchInput.value);
    } catch (error) {
        console.error("Submit error:", error);
        showToast(error.message, "error");
    } finally {
        setSubmitLoading(false);
    }
}

window.openFormModal = function(id = null) {
    clearForm();
    editPatientId = id;
    
    if (id) {
        modalTitle.textContent = "Modify Patient Record";
        const patient = patientsState.find(p => p.id === id);
        if (patient) {
            formIdInput.value = patient.id;
            formName.value = patient.full_name;
            formDob.value = patient.dob;
            formEmail.value = patient.email;
            formGlucose.value = patient.glucose;
            formHaemoglobin.value = patient.haemoglobin;
            formCholesterol.value = patient.cholesterol;
        }
    } else {
        modalTitle.textContent = "Create Patient Diagnostics";
    }
    
    formModal.classList.remove("hidden");
    document.body.style.overflow = "hidden"; // Prevent background scroll
};

function closeFormModal() {
    formModal.classList.add("hidden");
    document.body.style.overflow = "";
    clearForm();
}

function clearForm() {
    patientForm.reset();
    editPatientId = null;
    formIdInput.value = "";
    
    // Clear validation borders/messages
    const inputs = [formName, formDob, formEmail, formGlucose, formHaemoglobin, formCholesterol];
    inputs.forEach(input => {
        input.classList.remove("invalid");
    });
    
    const errors = ["error-name", "error-dob", "error-email", "error-glucose", "error-haemoglobin", "error-cholesterol"];
    errors.forEach(errId => {
        const errEl = document.getElementById(errId);
        if (errEl) {
            errEl.textContent = "";
            errEl.classList.remove("show");
        }
    });
}

function setSubmitLoading(isLoading) {
    const textSpan = btnSubmitForm.querySelector(".btn-text");
    const spinnerSpan = btnSubmitForm.querySelector(".btn-spinner");
    
    if (isLoading) {
        btnSubmitForm.disabled = true;
        textSpan.textContent = "Evaluating AI Remarks...";
        spinnerSpan.classList.remove("hidden");
    } else {
        btnSubmitForm.disabled = false;
        textSpan.textContent = "Process & Save";
        spinnerSpan.classList.add("hidden");
    }
}

/* ==========================================================================
   CRUD: Delete Operations
   ========================================================================== */

window.confirmDeletePatient = function(id) {
    const patient = patientsState.find(p => p.id === id);
    if (!patient) return;
    
    const confirmBox = confirm(`Are you sure you want to delete patient "${patient.full_name}"?\nThis action cannot be undone.`);
    if (confirmBox) {
        deletePatient(id);
    }
};

async function deletePatient(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/patients/${id}`, {
            method: "DELETE"
        });
        
        if (!response.ok) {
            throw new Error("Unable to delete the record on server.");
        }
        
        showToast("Patient record successfully deleted.", "success");
        fetchPatients(searchInput.value);
    } catch (error) {
        console.error("Delete error:", error);
        showToast(error.message, "error");
    }
}

/* ==========================================================================
   AI Remarks / Report Rendering (Markdown to HTML Parser)
   ========================================================================== */

window.showAIReport = function(id) {
    const patient = patientsState.find(p => p.id === id);
    if (!patient) return;
    
    document.getElementById("remarks-patient-name").textContent = patient.full_name;
    document.getElementById("remarks-patient-meta").textContent = `Age: ${calculateAge(patient.dob)} | Email: ${patient.email} | Tested: ${formatDate(patient.created_at)}`;
    
    const risk = determineRiskLevel(patient);
    const badge = document.getElementById("remarks-risk-badge");
    badge.className = `risk-badge-large ${risk}`;
    badge.textContent = `${risk} Risk`;
    
    // Parse remarks Markdown contents to styled HTML
    const container = document.getElementById("remarks-markdown-content");
    container.innerHTML = parseMarkdown(patient.remarks || "No remarks generated yet.");
    
    remarksModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
};

function closeRemarksModal() {
    remarksModal.classList.add("hidden");
    document.body.style.overflow = "";
}

function parseMarkdown(md) {
    let html = md;
    
    // Headings (e.g. ### Title)
    html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>');
    
    // Bold tags (e.g. **Text**)
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Bullets (e.g. - Text)
    // Wrap entire list segments in <ul> tags
    let inList = false;
    const lines = html.split('\n');
    const processedLines = lines.map(line => {
        const bulletMatch = line.match(/^-\s+(.*?)$/);
        const numberMatch = line.match(/^\d+\.\s+(.*?)$/);
        
        if (bulletMatch) {
            return `<li>${bulletMatch[1]}</li>`;
        } else if (numberMatch) {
            return `<li>${numberMatch[1]}</li>`;
        }
        return line;
    });
    
    html = processedLines.join('\n');
    
    // Simple table parser
    // Look for lines containing "|"
    const tableRegex = /\|(.+)\|/g;
    let inTable = false;
    let tableHtml = "<table>";
    
    const parsedLinesWithTables = html.split('\n').map(line => {
        if (line.trim().startsWith('|')) {
            // Check if it's separator row
            if (line.includes(':---') || line.includes('---:')) {
                return ''; // skip separators
            }
            
            const cells = line.split('|').map(c => c.trim()).filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);
            let rowHtml = "<tr>";
            cells.forEach(cell => {
                // Determine header tags
                if (line.includes('**Marker**') || !inTable) {
                    rowHtml += `<th>${cell}</th>`;
                } else {
                    rowHtml += `<td>${cell}</td>`;
                }
            });
            rowHtml += "</tr>";
            
            if (!inTable) {
                inTable = true;
                return `<table>${rowHtml}`;
            }
            return rowHtml;
        } else {
            if (inTable) {
                inTable = false;
                return `</table>${line}`;
            }
        }
        return line;
    });
    
    html = parsedLinesWithTables.filter(l => l !== '').join('<br>');
    // Clean up excessive br lines
    html = html.replace(/(<br>\s*){2,}/g, '<br>');
    
    return html;
}

/* ==========================================================================
   Form Input Validations (Real-time Validation Functions)
   ========================================================================== */

function validateField(inputElement, errorElementId, validationFn) {
    const errorElement = document.getElementById(errorElementId);
    const value = inputElement.value;
    const validationResult = validationFn(value);
    
    if (validationResult.isValid) {
        inputElement.classList.remove("invalid");
        errorElement.textContent = "";
        errorElement.classList.remove("show");
        return true;
    } else {
        inputElement.classList.add("invalid");
        errorElement.textContent = validationResult.message;
        errorElement.classList.add("show");
        return false;
    }
}

function validateName(name) {
    const stripped = name.trim();
    if (!stripped) return { isValid: false, message: "Full Name is required." };
    if (stripped.length < 2) return { isValid: false, message: "Name must be at least 2 characters." };
    return { isValid: true };
}

function validateDob(dobString) {
    if (!dobString) return { isValid: false, message: "Date of Birth is required." };
    
    const dob = new Date(dobString);
    const today = new Date();
    today.setHours(0,0,0,0);
    
    if (dob > today) {
        return { isValid: false, message: "Date of Birth cannot be in the future." };
    }
    
    const age = today.getFullYear() - dob.getFullYear();
    if (age > 120) {
        return { isValid: false, message: "Please check Date of Birth (maximum age 120)." };
    }
    
    return { isValid: true };
}

function validateEmail(email) {
    if (!email) return { isValid: false, message: "Email address is required." };
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return { isValid: false, message: "Please enter a valid email address (e.g. user@domain.com)." };
    }
    return { isValid: true };
}

function validateNumeric(value, min, max, name) {
    if (value === "") return { isValid: false, message: `${name} value is required.` };
    const num = parseFloat(value);
    if (isNaN(num)) return { isValid: false, message: `${name} must be a number.` };
    if (num <= 0) return { isValid: false, message: `${name} must be positive.` };
    if (num < min || num > max) {
        return { isValid: false, message: `Realistic range for ${name}: ${min} to ${max}.` };
    }
    return { isValid: true };
}

/* ==========================================================================
   Helper Utilities (Stats, Dates, Search Debounce, Loader)
   ========================================================================== */

function updateStatistics(patients) {
    const total = patients.length;
    let high = 0;
    let moderate = 0;
    let low = 0;
    
    patients.forEach(patient => {
        const risk = determineRiskLevel(patient);
        if (risk === "high") high++;
        else if (risk === "moderate") moderate++;
        else low++;
    });
    
    document.getElementById("stat-total").textContent = total;
    document.getElementById("stat-high").textContent = high;
    document.getElementById("stat-borderline").textContent = moderate;
    document.getElementById("stat-healthy").textContent = low;
}

function handleSearch(e) {
    fetchPatients(e.target.value);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function showLoader(isLoading) {
    if (isLoading) {
        dashboardLoader.classList.remove("hidden");
    } else {
        dashboardLoader.classList.add("hidden");
    }
}

function calculateAge(dobString) {
    const dob = new Date(dobString);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--;
    }
    return age;
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

function showToast(message, type = "info") {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    let iconSvg = "";
    if (type === "success") {
        iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (type === "error") {
        iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
    } else {
        iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }
    
    toast.innerHTML = `
        ${iconSvg}
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto dismiss after 4 seconds
    setTimeout(() => {
        toast.classList.add("fade-out");
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}
