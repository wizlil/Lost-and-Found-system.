
// =====================================
// LOST & FOUND MANAGEMENT SYSTEM
// =====================================

const STORAGE_KEY = "items";

// Load items safely from localStorage
function loadItems() {
    try {
        const savedItems = localStorage.getItem(STORAGE_KEY);

        if (!savedItems) {
            return [];
        }

        const parsedItems = JSON.parse(savedItems);

        if (!Array.isArray(parsedItems)) {
            return [];
        }

        return parsedItems.filter(item =>
            item &&
            typeof item === "object" &&
            item.id !== undefined
        );

    } catch (error) {
        console.error("Error loading items:", error);
        return [];
    }
}

let items = loadItems();


// Save items safely
function saveItems() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        return true;

    } catch (error) {
        console.error("Error saving items:", error);
        showToast("Could not save data. Storage may be full.", "error");
        return false;
    }
}


// =====================================
// TOAST NOTIFICATION
// =====================================

function showToast(message, type = "success") {

    let container = document.querySelector(".toast-container");

    if (!container) {
        container = document.createElement("div");
        container.className = "toast-container";
        container.setAttribute("aria-live", "polite");
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("show");
    }, 10);

    setTimeout(() => {
        toast.classList.remove("show");

        setTimeout(() => {
            toast.remove();
        }, 300);

    }, 3000);
}


// =====================================
// DASHBOARD STATISTICS
// =====================================

function updateDashboard() {

    const total = items.length;

    const lost = items.filter(item =>
        item.status === "Lost"
    ).length;

    const found = items.filter(item =>
        item.status === "Found"
    ).length;

    const returned = items.filter(item =>
        item.status === "Returned"
    ).length;

    const totalElement = document.getElementById("totalItems");
    const lostElement = document.getElementById("lostItems");
    const foundElement = document.getElementById("foundItems");
    const returnedElement = document.getElementById("returnedItems");

    if (totalElement) totalElement.textContent = total;
    if (lostElement) lostElement.textContent = lost;
    if (foundElement) foundElement.textContent = found;
    if (returnedElement) returnedElement.textContent = returned;
}


// =====================================
// REPORT FORM - ADD AND EDIT
// =====================================

const reportForm = document.getElementById("reportForm");

if (reportForm) {

    const itemName = document.getElementById("itemName");
    const itemCategory = document.getElementById("itemCategory");
    const itemStatus = document.getElementById("itemStatus");
    const itemLocation = document.getElementById("itemLocation");
    const itemDate = document.getElementById("itemDate");
    const itemContact = document.getElementById("itemContact");
    const itemDescription = document.getElementById("itemDescription");

    const submitButton = document.getElementById("submitButton");
    const buttonText = document.getElementById("buttonText");
    const loadingSpinner = document.getElementById("loadingSpinner");
    const formTitle = document.getElementById("formTitle");

    // Check whether user wants to edit an item
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get("edit");

    let editingItem = null;

    if (editId) {

        editingItem = items.find(item =>
            String(item.id) === editId
        );

        if (editingItem) {

            itemName.value = editingItem.name || "";
            itemCategory.value = editingItem.category || "";
            itemStatus.value = editingItem.status || "";
            itemLocation.value = editingItem.location || "";
            itemDate.value = editingItem.date || "";
            itemContact.value = editingItem.contact || "";
            itemDescription.value = editingItem.description || "";

            formTitle.textContent = "Edit Item";
            buttonText.textContent = "Update Item";

        } else {
            showToast("Item not found.", "error");
        }
    }


    // Submit form
    reportForm.addEventListener("submit", function(event) {

        event.preventDefault();

        if (!reportForm.checkValidity()) {
            reportForm.reportValidity();
            return;
        }

        const itemData = {
            id: editingItem ? editingItem.id : Date.now().toString() + Math.random().toString(16).slice(2),
            name: itemName.value.trim(),
            category: itemCategory.value,
            status: itemStatus.value,
            location: itemLocation.value.trim(),
            date: itemDate.value,
            contact: itemContact.value.trim(),
            description: itemDescription.value.trim(),
            createdAt: editingItem
                ? (editingItem.createdAt || Date.now())
                : Date.now()
        };

        // Show loading
        submitButton.disabled = true;
        buttonText.textContent = "Please wait...";
        loadingSpinner.hidden = false;

        if (editingItem) {

            const index = items.findIndex(item =>
                String(item.id) === String(editingItem.id)
            );

            if (index !== -1) {
                items[index] = itemData;
            }

        } else {
            items.push(itemData);
        }

        const saved = saveItems();

        if (saved) {

            showToast(
                editingItem
                    ? "Item updated successfully!"
                    : "Item reported successfully!",
                "success"
            );

            setTimeout(() => {
                window.location.href = "items.html";
            }, 900);

        } else {

            // Restore button if saving fails
            if (editingItem) {
                const index = items.findIndex(item =>
                    String(item.id) === String(editingItem.id)
                );

                if (index !== -1) {
                    items[index] = editingItem;
                }

            } else {
                items.pop();
            }

            submitButton.disabled = false;
            buttonText.textContent = editingItem
                ? "Update Item"
                : "Submit Report";

            loadingSpinner.hidden = true;
        }
    });
}


// =====================================
// DISPLAY ALL ITEMS
// =====================================

function displayItems() {

    const itemList = document.getElementById("itemList");
    const emptyMessage = document.getElementById("emptyMessage");

    if (!itemList || !emptyMessage) {
        return;
    }

    const searchInput = document.getElementById("searchInput");
    const filterStatus = document.getElementById("filterStatus");

    const searchText = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const selectedStatus = filterStatus
        ? filterStatus.value
        : "All";

    // Filter items without changing original array
    let filteredItems = items.filter(item => {

        const name = (item.name || "").toLowerCase();
        const category = (item.category || "").toLowerCase();
        const location = (item.location || "").toLowerCase();

        const matchesSearch =
            name.includes(searchText) ||
            category.includes(searchText) ||
            location.includes(searchText);

        const matchesStatus =
            selectedStatus === "All" ||
            item.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    // Sort newest first
    filteredItems = filteredItems.slice().sort((a, b) => {
        const dateA = new Date(a.date || 0).getTime();
        const dateB = new Date(b.date || 0).getTime();

        return dateB - dateA;
    });

    itemList.innerHTML = "";

    if (filteredItems.length === 0) {
        emptyMessage.style.display = "block";
        return;
    }

    emptyMessage.style.display = "none";

    filteredItems.forEach(item => {

        const row = document.createElement("tr");

        const statusClass = (item.status || "").toLowerCase();

        const statusBadge = `
            <span class="status-badge ${statusClass}">
                ${escapeHTML(item.status || "Unknown")}
            </span>
        `;

        let actionButtons = `
            <div class="action-buttons">

                <a
                    href="report.html?edit=${encodeURIComponent(item.id)}"
                    class="small-btn edit-btn"
                >
                    Edit
                </a>
        `;

        if (item.status !== "Returned") {
            actionButtons += `
                <button
                    type="button"
                    class="small-btn return-btn"
                    data-action="return"
                    data-id="${escapeHTML(item.id)}"
                >
                    Mark Returned
                </button>
            `;
        }

        actionButtons += `
                <button
                    type="button"
                    class="small-btn delete-btn"
                    data-action="delete"
                    data-id="${escapeHTML(item.id)}"
                >
                    Delete
                </button>

            </div>
        `;

        row.innerHTML = `
            <td>${escapeHTML(item.name || "")}</td>
            <td>${escapeHTML(item.category || "")}</td>
            <td>${escapeHTML(item.location || "")}</td>
            <td>${escapeHTML(item.date || "")}</td>
            <td>${statusBadge}</td>
            <td>${actionButtons}</td>
        `;

        itemList.appendChild(row);
    });
}


// Escape HTML to display user input safely
function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(character) {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return characters[character];
    });
}


// =====================================
// SEARCH AND FILTER
// =====================================

const searchInput = document.getElementById("searchInput");
const filterStatus = document.getElementById("filterStatus");

if (searchInput) {
    searchInput.addEventListener("input", displayItems);
}

if (filterStatus) {
    filterStatus.addEventListener("change", displayItems);
}


// =====================================
// EDIT / DELETE / MARK RETURNED
// =====================================

const itemListElement = document.getElementById("itemList");

if (itemListElement) {

    itemListElement.addEventListener("click", function(event) {

        const button = event.target.closest("button[data-action]");

        if (!button) {
            return;
        }

        const action = button.dataset.action;
        const itemId = button.dataset.id;

        const item = items.find(item =>
            String(item.id) === String(itemId)
        );

        if (!item) {
            showToast("Item not found.", "error");
            return;
        }


        // Delete item
        if (action === "delete") {

            const confirmDelete = confirm(
                "Are you sure you want to delete this item?"
            );

            if (!confirmDelete) {
                return;
            }

            const oldItems = items;

            items = items.filter(item =>
                String(item.id) !== String(itemId)
            );

            if (saveItems()) {
                showToast("Item deleted successfully!", "success");
                displayItems();
            } else {
                items = oldItems;
            }
        }


        // Mark item as returned
        if (action === "return") {

            const oldStatus = item.status;

            item.status = "Returned";

            if (saveItems()) {
                showToast("Item marked as returned!", "success");
                displayItems();
            } else {
                item.status = oldStatus;
            }
        }

    });
}


// =====================================
// INITIAL PAGE LOAD
// =====================================

updateDashboard();
displayItems();
