// Shows a short green "success" pop-up at the top of the page after an item is submitted.
// The Report Lost Item / Upload Found Item pages add "submitted=1" to the address when they send the user here.

function showSubmittedToast(message) {
    const params = new URLSearchParams(window.location.search);

    // Only show the pop-up right after a submission
    if (params.get("submitted") !== "1") {
        return;
    }

    // Create the pop-up
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    document.body.appendChild(toast);

    // Fade out after 4 seconds, then remove it
    setTimeout(() => toast.classList.add("toast-hide"), 4000);
    setTimeout(() => toast.remove(), 4600);

    // Remove "submitted=1" from the address, so refreshing the page doesn't show the pop-up again
    params.delete("submitted");
    const newAddress = window.location.pathname + (params.toString() ? "?" + params.toString() : "");
    history.replaceState(null, "", newAddress);
}

export { showSubmittedToast };