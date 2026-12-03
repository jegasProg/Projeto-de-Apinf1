
// DATA ATUAL

const dateElement = document.getElementById("currentDate");

const today = new Date();

const formattedDate = today.toLocaleDateString("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

dateElement.textContent =
    formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);


// TERMINAR SESSÃO

const logoutButton = document.getElementById("logoutButton");

logoutButton.addEventListener("click", function () {

    window.location.href = "index.html";

});
