// This script is responsible for handling the user's reporting of a lost item on the "Report Lost Item" page.
// Users first choose Uniform or Non-uniform: uniform items are picked from a dropdown, non-uniform items get a typed title.
// This includes the importing of Gemini as an AI Model for item categorization
import { db, storage } from "./firebase.js"
import { setupAICategory } from "./ai-category.js";
import { setupAIImageSuggest } from "./ai-image-suggest.js";
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js"; // firebase CDN
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-storage.js"; // firebase CDN

// Querying elements from the HTML
const formElement = document.getElementById("report-list-item-form");
const itemTypeSelect = document.getElementById("item-type");
const uniformSection = document.getElementById("uniform-section");
const uniformSelect = document.getElementById("uniform-item");
const titleSection = document.getElementById("title-section");
const titleInput = document.getElementById("item-title");
const categorySection = document.getElementById("category-section");
const categoryInput = document.getElementById("item-category");
const photoHint = document.getElementById("photo-hint");
const locationInput = document.getElementById("last-known-location");
const featuresInput = document.getElementById("distinguishing-features");
const dateInput = document.getElementById("date-lost");
const imageInput = document.getElementById("item-photo");
const buttonElement = document.getElementById("submit-btn");
const categoryLoadingMessage = document.getElementById("category-loading-message");


// Show the right fields depending on whether the item is a uniform or not
function updateItemType() {
    const isUniform = itemTypeSelect.value === "uniform";
    const isNonUniform = itemTypeSelect.value === "non-uniform";

    // Uniform: show the uniform dropdown
    uniformSection.classList.toggle("hidden", !isUniform);
    uniformSelect.required = isUniform;

    // Non-uniform: show the title box and category dropdown
    titleSection.classList.toggle("hidden", !isNonUniform);
    titleInput.required = isNonUniform;
    categorySection.classList.toggle("hidden", !isNonUniform);
    categoryInput.required = isNonUniform;

    // The AI tip only applies to non-uniform items (uniform items don't need a title or category typed)
    photoHint.classList.toggle("hidden", isUniform);
}

itemTypeSelect.addEventListener("change", updateItemType);
updateItemType(); // set the starting state when the page loads


// Form submission: no login needed, anyone can report a lost item
formElement.addEventListener("submit", async (event) => {
    event.preventDefault(); // prevent form from refreshing page
    buttonElement.disabled = true; // does not allow the user to click the button again while it is being submitted

    try {
        const isUniform = itemTypeSelect.value === "uniform";

        // extract the values of the inputs
        // Uniform items get their title from the dropdown and are always "clothing"
        const title = isUniform ? "Uniform – " + uniformSelect.value : titleInput.value;
        const category = isUniform ? "clothing" : categoryInput.value;
        const location = locationInput.value;
        const features = featuresInput.value.trim();
        const dateLost = dateInput.value;
        const imageFile = imageInput.files[0];

        // create an id for the photo
        const photoID = crypto.randomUUID(); // generate a random id for the photo

        // get extension of the image file
        const extension = imageFile.name.split(".").pop(); // get the extension of the file

        // upload the image to the firebase storage and generate a URL for it
        const storageRef = ref(storage, "lostItems/" + photoID + "." + extension);

        // upload the file to the path in storage
        await uploadBytes(storageRef, imageFile);
        const imageURL = await getDownloadURL(storageRef); // get the download URL of the uploaded image

        // get the collection
        const lostItemsCollection = collection(db, "lostItems");

        // make a timestamp from the date value
        // make the date local time at midnight
        const [year, month, day] = dateLost.split("-"); // split the date string
        const date = new Date(Number(year), Number(month) - 1, Number(day));

        // construct the lost item object to be saved in firestore
        const newLostItem = {
            itemTitle: title,
            itemType: itemTypeSelect.value, // "uniform" or "non-uniform"
            lastKnownLocation: location,
            lostItemCategory: category,
            distinguishingFeatures: features,
            date: date,
            imageURL: imageURL,
        };

        // add the new lost item to the collection
        await addDoc(lostItemsCollection, newLostItem);

        // navigate to the lost items page
        window.location.href = "lostitems.html?category=" + encodeURIComponent(category) + "&submitted=1";
    } catch (error) {
        // If anything fails, let the user know and allow them to try again
        console.error("Reporting lost item failed:", error);
        alert("Sorry, something went wrong while reporting your item. Please try again.");
        buttonElement.disabled = false;
    }
});


//Image Preview: Listen when the image changes, and display it as a preview before submission.
imageInput.addEventListener("change", () => {
    // Querying the user's file from their file input
    const file = imageInput.files[0];
    // Queries the image preview element from HTML
    const imagePreview = document.getElementById("image-preview");
    if (file) {
        // Reads the image file and makes the image preview visible on the screen
        const reader = new FileReader();
        reader.onload = () => {
            imagePreview.src = reader.result;
            imagePreview.classList.remove("hidden");
        };
        // Converts the image file in a readable URL in Firebase
        reader.readAsDataURL(file);
    } else {
        // If the user clicks cancel, it clears the data of the image preview and hides it so it is not visible
        imagePreview.src = "";
        imagePreview.classList.add("hidden");
    }
});

// AI Filter Feature: When the setupAICategory function is called, it will set up the event listener for the title input.
setupAICategory(titleInput, categoryInput, categoryLoadingMessage);
// AI Image Feature: suggest a title and category from the uploaded photo.
// Skipped for uniform items, since their title and category come from the uniform dropdown.
setupAIImageSuggest(imageInput, titleInput, categoryInput, categoryLoadingMessage,
    () => itemTypeSelect.value !== "uniform");