/*
    responsive-topnav.js

    Based on W3Schools "Responsive Topnav with Dropdown"
    https://www.w3schools.com/howto/howto_js_responsive_navbar_dropdown.asp
*/

const mainNav = document.getElementById("mainNav");
const menuToggle = mainNav.querySelector(".menu-toggle");

menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("responsive");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
});
