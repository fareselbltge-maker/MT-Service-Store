// ضع رابط دعوة سيرفر Discord الحقيقي هنا بعد إنشائه.
const DISCORD_INVITE_URL = "https://discord.gg/j4zBP8hcqX";

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

document.querySelectorAll(".discord-link, .order-link").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (DISCORD_INVITE_URL === "https://discord.com") {
      event.preventDefault();
      alert("أضف رابط دعوة سيرفر Discord الحقيقي في ملف script.js أولاً.");
      return;
    }
    link.href = DISCORD_INVITE_URL;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });
});

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();