
/* CLOUDTASK - TASK MANAGEMENT */

const API_URL = "/api/tasks";

const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const message = document.getElementById("message");
const submitBtn = document.getElementById("submitBtn");

let editingTaskId = null;
let tasks = [];

// Show messages
function showMessage(text, isError = false) {
    message.textContent = text;
    message.className = isError ? "message error" : "message";
}

// API request helper
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `Request failed: ${response.status}`);
    }

    if (response.status === 204) {
        return null;
    }

    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
        return response.json();
    }

    return null;
}

// Load all tasks
async function loadTasks() {
    taskList.innerHTML = '<p class="empty-state">Loading tasks...</p>';

    try {
        const data = await apiRequest(API_URL);

        // Supports either a direct array or Spring Page response
        tasks = Array.isArray(data) ? data : (data?.content || []);

        renderTasks();
        updateStatistics();

    } catch (error) {
        taskList.innerHTML =
            '<p class="empty-state">Unable to load tasks. Please check the server.</p>';

        showMessage(error.message, true);
        console.error("Loading tasks failed:", error);
    }
}

// Display tasks
function renderTasks() {
    taskList.innerHTML = "";

    if (tasks.length === 0) {
        taskList.innerHTML =
            '<p class="empty-state">No tasks yet. Create your first task!</p>';
        return;
    }

    tasks.forEach(task => {
        const card = document.createElement("div");

        card.className = `task-card ${task.completed ? "is-completed" : ""}`;

        const details = document.createElement("div");
        details.className = "task-details";

        const heading = document.createElement("h3");
        heading.textContent = task.title || "Untitled task";

        const description = document.createElement("p");
        description.textContent = task.description || "No description";

        details.append(heading, description);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const completeButton = document.createElement("button");
        completeButton.className = "complete-btn";
        completeButton.textContent = task.completed ? "Undo" : "Complete";
        completeButton.addEventListener("click", () => toggleTask(task));

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editTask(task));

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteTask(task));

        actions.append(completeButton, editButton, deleteButton);
        card.append(details, actions);

        taskList.appendChild(card);
    });
}

// Update dashboard counts
function updateStatistics() {
    const completed = tasks.filter(task => task.completed).length;
    const pending = tasks.length - completed;

    document.getElementById("totalCount").textContent = tasks.length;
    document.getElementById("completedCount").textContent = completed;
    document.getElementById("pendingCount").textContent = pending;
}

// Create or update task
taskForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();

    if (!title) {
        showMessage("Please enter a task title.", true);
        return;
    }

    const taskData = {
        title: title,
        description: description
    };

    submitBtn.disabled = true;

    try {
        if (editingTaskId !== null) {
            const existingTask = tasks.find(
                task => String(task.id) === String(editingTaskId)
            );

            await apiRequest(`${API_URL}/${editingTaskId}`, {
                method: "PUT",
                body: JSON.stringify({
                    ...taskData,
                    completed: existingTask?.completed ?? false
                })
            });

            showMessage("Task updated successfully!");
        } else {
            await apiRequest(API_URL, {
                method: "POST",
                body: JSON.stringify({
                    ...taskData,
                    completed: false
                })
            });

            showMessage("Task created successfully!");
        }

        resetForm();
        await loadTasks();

    } catch (error) {
        showMessage("Could not save task: " + error.message, true);
        console.error("Saving task failed:", error);
    } finally {
        submitBtn.disabled = false;
    }
});

// Edit task
function editTask(task) {
    editingTaskId = task.id;

    titleInput.value = task.title || "";
    descriptionInput.value = task.description || "";

    submitBtn.textContent = "Update Task";
    showMessage("Editing selected task.");

    titleInput.focus();
}

// Complete or undo task
async function toggleTask(task) {
    try {
        await apiRequest(`${API_URL}/${task.id}`, {
            method: "PUT",
            body: JSON.stringify({
                title: task.title,
                description: task.description,
                completed: !task.completed
            })
        });

        showMessage(
            task.completed ? "Task marked as pending." : "Task completed!"
        );

        await loadTasks();

    } catch (error) {
        showMessage("Could not update task: " + error.message, true);
        console.error("Updating task failed:", error);
    }
}

// Delete task
async function deleteTask(task) {
    if (!confirm(`Delete "${task.title}"?`)) {
        return;
    }

    try {
        await apiRequest(`${API_URL}/${task.id}`, {
            method: "DELETE"
        });

        showMessage("Task deleted successfully!");
        await loadTasks();

    } catch (error) {
        showMessage("Could not delete task: " + error.message, true);
        console.error("Deleting task failed:", error);
    }
}

// Reset form
function resetForm() {
    taskForm.reset();
    editingTaskId = null;
    submitBtn.textContent = "+ Create Task";
}

// Load tasks when page opens
document.addEventListener("DOMContentLoaded", loadTasks);
