// Página de visado de turismo: solo menú móvil y año del pie
const nav = document.getElementById("nav");
document.getElementById("burger").addEventListener("click", (e) => { const open = nav.classList.toggle("is-open"); e.currentTarget.setAttribute("aria-expanded", open); });
document.querySelectorAll("#menu a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("is-open")));
document.getElementById("year").textContent = new Date().getFullYear();
