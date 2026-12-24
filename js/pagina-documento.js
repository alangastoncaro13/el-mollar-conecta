// Páginas de solo texto: términos, privacidad, instalación y falta de conexión.
document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
document.getElementById("reintentar")?.addEventListener("click", () => location.reload());
