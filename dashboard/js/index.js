// ==========================================================================
// AI Email Action Manager — Dashboard Logic (index.js)
// ==========================================================================

// DOM Elements
const userEmailElement = document.getElementById("user-email");
const userAvatarElement = document.getElementById("user-avatar");
const logoutButton = document.getElementById("logout-button");
const dashboardLayout = document.getElementById("dashboard-layout");
const errorBanner = document.getElementById("error-banner");
const errorBannerText = document.getElementById("error-banner-text");
const btnRetryFetch = document.getElementById("btn-retry-fetch");

// Metric Elements
const statTotalEmails = document.getElementById("stat-total-emails");
const statTotalTasks = document.getElementById("stat-total-tasks");
const statOverdueTasks = document.getElementById("stat-overdue-tasks");
const statDueSoonTasks = document.getElementById("stat-duesoon-tasks");

const statusPendingQty = document.getElementById("status-pending-qty");
const statusInprogressQty = document.getElementById("status-inprogress-qty");
const statusCompletedQty = document.getElementById("status-completed-qty");
const statusOverdueQty = document.getElementById("status-overdue-qty");
const statusTotalCount = document.getElementById("status-total-count");

const priorityHighText = document.getElementById("priority-high-text");
const priorityMediumText = document.getElementById("priority-medium-text");
const priorityLowText = document.getElementById("priority-low-text");
const priorityHighBar = document.getElementById("priority-high-bar");
const priorityMediumBar = document.getElementById("priority-medium-bar");
const priorityLowBar = document.getElementById("priority-low-bar");

const tasksTableBody = document.getElementById("tasks-table-body");

/**
 * Escapes HTML characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/**
 * Formats an ISO date string into a readable date (e.g., "Nov 25, 2026").
 * Preserves empty representation if null.
 * @param {string|null} dateString
 * @returns {string}
 */
function formatDate(dateString) {
    if (!dateString) return "—";
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return escapeHtml(dateString);
        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });
    } catch {
        return escapeHtml(dateString);
    }
}

/**
 * Evaluates whether a task is overdue or due soon.
 * Only uncompleted tasks with valid deadlines can be overdue or due soon.
 * @param {string|null} dueDateString
 * @param {boolean} isCompleted
 * @returns {{ isOverdue: boolean, isDueSoon: boolean }}
 */
function evaluateDeadline(dueDateString, isCompleted) {
    if (!dueDateString || isCompleted) {
        return { isOverdue: false, isDueSoon: false };
    }

    try {
        const dueDate = new Date(dueDateString);
        if (isNaN(dueDate.getTime())) {
            return { isOverdue: false, isDueSoon: false };
        }

        const now = new Date();
        const diffMs = dueDate.getTime() - now.getTime();
        const fortyEightHoursMs = 48 * 60 * 60 * 1000;

        const isOverdue = diffMs < 0;
        const isDueSoon = diffMs >= 0 && diffMs <= fortyEightHoursMs;

        return { isOverdue, isDueSoon };
    } catch {
        return { isOverdue: false, isDueSoon: false };
    }
}

/**
 * Resolves priority badge class and label.
 * Preserves the actual value and does not replace unknown values with default priorities.
 * @param {string|null} rawPriority
 * @returns {{ key: string, label: string }}
 */
function getPriorityInfo(rawPriority) {
    if (rawPriority === null || rawPriority === undefined) {
        return { key: "default", label: "—" };
    }

    const normalized = String(rawPriority).trim().toLowerCase();
    if (normalized === "high") {
        return { key: "high", label: "High" };
    }
    if (normalized === "medium") {
        return { key: "medium", label: "Medium" };
    }
    if (normalized === "low") {
        return { key: "low", label: "Low" };
    }

    // Preserve the raw database value safely
    return { key: "default", label: String(rawPriority) };
}

/**
 * Resolves status badge class and label.
 * Preserves the actual value and does not replace unknown values with default statuses.
 * @param {string|null} rawStatus
 * @returns {{ key: string, label: string }}
 */
function getStatusInfo(rawStatus) {
    if (rawStatus === null || rawStatus === undefined) {
        return { key: "default", label: "—" };
    }

    const normalized = String(rawStatus).trim().toLowerCase();
    if (normalized === "pending") {
        return { key: "pending", label: "Pending" };
    }
    if (normalized === "in_progress" || normalized === "in-progress") {
        return { key: "in-progress", label: "In Progress" };
    }
    if (normalized === "completed") {
        return { key: "completed", label: "Completed" };
    }

    // Preserve the raw database value safely
    return { key: "default", label: String(rawStatus) };
}

/**
 * Fetches real email and task records from Supabase and populates the dashboard.
 */
async function loadDashboardData() {
    try {
        if (errorBanner) errorBanner.style.display = "none";

        // 1. Fetch records from the emails table
        const { data: emailsData, count: emailsCount, error: emailsError } = await supabaseClient
            .from("emails")
            .select("id, sender_name, sender_email, subject, body_text, received_at", { count: "exact" });

        if (emailsError) {
            console.warn("Could not retrieve emails table:", emailsError.message);
        }

        const emailsList = emailsData || [];
        const totalEmails = emailsCount !== null && emailsCount !== undefined ? emailsCount : emailsList.length;

        // 2. Fetch tasks joined with their associated email records (tasks.email_id = emails.id)
        let tasksList = [];
        const { data: joinedTasks, error: joinedError } = await supabaseClient
            .from("tasks")
            .select("id, email_id, title, description, priority, status, due_date, emails(id, sender_name, sender_email, subject, body_text, received_at)")
            .order("id", { ascending: false });

        if (!joinedError && joinedTasks) {
            tasksList = joinedTasks;
        } else {
            // Fallback: Query tasks directly and link with emails by email_id
            const { data: directTasks, error: directTasksError } = await supabaseClient
                .from("tasks")
                .select("id, email_id, title, description, priority, status, due_date")
                .order("id", { ascending: false });

            if (directTasksError) {
                throw directTasksError;
            }

            tasksList = directTasks || [];

            if (emailsList.length > 0) {
                const emailsMap = new Map(emailsList.map(e => [e.id, e]));
                tasksList.forEach(task => {
                    task.emails = task.email_id ? emailsMap.get(task.email_id) || null : null;
                });
            }
        }

        // 3. Compute metrics dynamically using exact database values
        const totalTasks = tasksList.length;
        let pendingCount = 0;
        let inProgressCount = 0;
        let completedCount = 0;
        let overdueCount = 0;
        let dueSoonCount = 0;

        let highPriorityCount = 0;
        let mediumPriorityCount = 0;
        let lowPriorityCount = 0;

        tasksList.forEach(task => {
            const statusInfo = getStatusInfo(task.status);
            const priorityInfo = getPriorityInfo(task.priority);
            const isCompleted = statusInfo.key === "completed";

            // Count valid statuses without forcing invalid values
            if (statusInfo.key === "pending") pendingCount++;
            else if (statusInfo.key === "in-progress") inProgressCount++;
            else if (statusInfo.key === "completed") completedCount++;

            // Count deadline metrics independently
            const { isOverdue, isDueSoon } = evaluateDeadline(task.due_date, isCompleted);
            if (isOverdue) overdueCount++;
            if (isDueSoon) dueSoonCount++;

            // Count valid priorities without forcing invalid values
            if (priorityInfo.key === "high") highPriorityCount++;
            else if (priorityInfo.key === "medium") mediumPriorityCount++;
            else if (priorityInfo.key === "low") lowPriorityCount++;
        });

        // 4. Update Section A: Statistics Cards
        if (statTotalEmails) statTotalEmails.textContent = totalEmails;
        if (statTotalTasks) statTotalTasks.textContent = totalTasks;
        if (statOverdueTasks) statOverdueTasks.textContent = overdueCount;
        if (statDueSoonTasks) statDueSoonTasks.textContent = dueSoonCount;

        // 5. Update Section B: Task Status Overview
        if (statusPendingQty) statusPendingQty.textContent = pendingCount;
        if (statusInprogressQty) statusInprogressQty.textContent = inProgressCount;
        if (statusCompletedQty) statusCompletedQty.textContent = completedCount;
        if (statusOverdueQty) statusOverdueQty.textContent = overdueCount;
        if (statusTotalCount) statusTotalCount.textContent = `${totalTasks} Tasks`;

        // 6. Update Section C: Task Priority Overview
        if (priorityHighText) priorityHighText.textContent = `${highPriorityCount} tasks`;
        if (priorityMediumText) priorityMediumText.textContent = `${mediumPriorityCount} tasks`;
        if (priorityLowText) priorityLowText.textContent = `${lowPriorityCount} tasks`;

        const highPercent = totalTasks > 0 ? Math.round((highPriorityCount / totalTasks) * 100) : 0;
        const medPercent = totalTasks > 0 ? Math.round((mediumPriorityCount / totalTasks) * 100) : 0;
        const lowPercent = totalTasks > 0 ? Math.round((lowPriorityCount / totalTasks) * 100) : 0;

        if (priorityHighBar) priorityHighBar.style.width = `${highPercent}%`;
        if (priorityMediumBar) priorityMediumBar.style.width = `${medPercent}%`;
        if (priorityLowBar) priorityLowBar.style.width = `${lowPercent}%`;

        // 7. Render Section D: Tasks Table
        renderTasksTable(tasksList);

    } catch (err) {
        console.error("Failed to load dashboard data from Supabase:", err);
        if (errorBanner) {
            errorBanner.style.display = "flex";
            if (errorBannerText) {
                errorBannerText.textContent = `Error loading data: ${err.message || "Failed to query Supabase"}`;
            }
        }

        if (tasksTableBody) {
            tasksTableBody.innerHTML = `
                <tr>
                    <td colspan="5">
                        <div class="empty-state">
                            <span class="empty-state-title">Unable to load tasks</span>
                            <p class="empty-state-text">${escapeHtml(err.message || "Please check your network connection and reload.")}</p>
                        </div>
                    </td>
                </tr>
            `;
        }
    }
}

/**
 * Renders the table of tasks preserving actual database column values.
 * @param {Array} tasks
 */
function renderTasksTable(tasks) {
    if (!tasksTableBody) return;

    if (!tasks || tasks.length === 0) {
        tasksTableBody.innerHTML = `
            <tr>
                <td colspan="5">
                    <div class="empty-state">
                        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M9 11l3 3L22 4"></path>
                            <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"></path>
                        </svg>
                        <span class="empty-state-title">No tasks found</span>
                        <p class="empty-state-text">No action items found in the database yet. When emails are processed, extracted tasks will appear here.</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    const rowsHtml = tasks.map(task => {
        // Preserve actual database values without replacing with fake defaults
        const title = escapeHtml(task.title || "");
        const description = task.description ? escapeHtml(task.description) : "";

        // Status & Priority with preservation of unexpected values
        const priorityInfo = getPriorityInfo(task.priority);
        const statusInfo = getStatusInfo(task.status);

        // Due date & Deadline tags
        const formattedDate = formatDate(task.due_date);
        const isCompleted = statusInfo.key === "completed";
        const { isOverdue, isDueSoon } = evaluateDeadline(task.due_date, isCompleted);

        let deadlineBadge = "";
        if (isOverdue) {
            deadlineBadge = `<span class="deadline-indicator overdue">Overdue</span>`;
        } else if (isDueSoon) {
            deadlineBadge = `<span class="deadline-indicator due-soon">Due Soon</span>`;
        }

        // Original Email details using sender_name, sender_email, and subject
        const email = task.emails || null;
        let emailSubject = "";
        let emailSender = "";

        if (email) {
            if (email.subject !== null && email.subject !== undefined) {
                emailSubject = escapeHtml(email.subject);
            }

            const hasName = email.sender_name !== null && email.sender_name !== undefined && String(email.sender_name).trim() !== "";
            const hasEmail = email.sender_email !== null && email.sender_email !== undefined && String(email.sender_email).trim() !== "";

            if (hasName && hasEmail) {
                emailSender = `${escapeHtml(email.sender_name)} &lt;${escapeHtml(email.sender_email)}&gt;`;
            } else if (hasName) {
                emailSender = escapeHtml(email.sender_name);
            } else if (hasEmail) {
                emailSender = escapeHtml(email.sender_email);
            }
        }

        return `
            <tr>
                <td class="cell-title">
                    <div class="task-title-group">
                        <span class="task-name">${title || "—"}</span>
                        ${description ? `
                            <div class="task-desc-wrapper">
                                <p class="task-description">${description}</p>
                                <div class="task-desc-tooltip" role="tooltip">${description}</div>
                            </div>
                        ` : ""}
                    </div>
                </td>
                <td>
                    <span class="priority-badge-tag ${priorityInfo.key}">${escapeHtml(priorityInfo.label)}</span>
                </td>
                <td>
                    <span class="status-badge-tag ${statusInfo.key}">${escapeHtml(statusInfo.label)}</span>
                </td>
                <td>
                    <div class="due-date-wrapper">
                        <span class="due-date-value">${formattedDate}</span>
                        ${deadlineBadge}
                    </div>
                </td>
                <td>
                    <div class="email-meta-group">
                        <span class="email-subject" title="${emailSubject}">${emailSubject || "—"}</span>
                        ${emailSender ? `<span class="email-sender" title="${emailSender}">From: ${emailSender}</span>` : ""}
                    </div>
                </td>
            </tr>
        `;
    }).join("");

    tasksTableBody.innerHTML = rowsHtml;
}

/**
 * Verifies session authentication with Supabase and guards the dashboard.
 */
async function verifyUserAccount() {
    try {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error) throw error;

        if (!data.session) {
            window.location.replace("login.html");
            return;
        }

        const { data: userData, error: userError } = await supabaseClient.auth.getUser();
        if (userError) throw userError;

        if (!userData.user || !userData.user.email_confirmed_at) {
            await supabaseClient.auth.signOut();
            window.location.replace("login.html");
            return;
        }

        if (userEmailElement && userData.user.email) {
            userEmailElement.textContent = userData.user.email;
            if (userAvatarElement) {
                userAvatarElement.textContent = userData.user.email.charAt(0).toUpperCase();
            }
        }

        if (dashboardLayout) {
            dashboardLayout.style.display = "flex";
        }

        // Load real database data from Supabase
        await loadDashboardData();

    } catch (error) {
        console.error("Authentication verification failed:", error);
        window.location.replace("login.html");
    }
}

// Retry button listener
if (btnRetryFetch) {
    btnRetryFetch.addEventListener("click", () => {
        loadDashboardData();
    });
}

// Logout button listener
if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "Logging out...";

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            console.error("Logout error:", error.message);
            logoutButton.disabled = false;
            logoutButton.textContent = "Log out";
            return;
        }

        window.location.href = "login.html";
    });
}

// Run verification on page load
verifyUserAccount();
