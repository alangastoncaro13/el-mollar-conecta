// contacto.html: consultas a la administración y sus respuestas.

const formularioConsulta = document.getElementById("form-consulta");
document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
mostrar("consulta-tema", opciones(Object.entries(TEMAS_CONSULTA), location.hash.slice(1)));

if (CORREO_CONTACTO) {
  const correo = document.getElementById("correo-contacto");
  correo.innerHTML = `También podés escribir a <a class="enlace" href="mailto:${texto(CORREO_CONTACTO)}">${texto(CORREO_CONTACTO)}</a>.`;
  correo.hidden = false;
}

function Consulta({ tema, texto: consulta, respuesta, respondida_en: respondida, creado_en: fecha }) {
  return `<li class="tarjeta-admin">
    <div class="administrar__titulo"><h3>${TEMAS_CONSULTA[tema]}</h3>${Estado(respuesta ? { nombre: "Respondida", tono: "salvia" } : { nombre: "Enviada", tono: "arena" })}</div>
    <p class="viaje__observaciones">${texto(consulta)}</p>
    <small>${momentoLegible(fecha)}</small>
    ${respuesta ? `<p class="viaje__observaciones"><strong>Respuesta de la administración:</strong> ${texto(respuesta)}</p><small>${momentoLegible(respondida)}</small>` : ""}
  </li>`;
}

async function mostrarConsultas() {
  const consultas = await Conexion.llamar("mis_consultas");
  mostrar("lista-consultas", consultas.map(Consulta).join("") || '<li class="campo__ayuda">Todavía no escribiste.</li>');
}

formularioConsulta.addEventListener("submit", (evento) => {
  evento.preventDefault();
  ocupar(formularioConsulta.querySelector('[type="submit"]'), async () => {
    const { tema, texto: consulta } = Object.fromEntries(new FormData(formularioConsulta));
    await Conexion.llamar("consultar_administracion", { p_tema: tema, p_texto: consulta });
    formularioConsulta.elements.texto.value = "";
    mostrarAviso("Listo, la enviamos");
    await mostrarConsultas();
  }, formularioConsulta);
});

if (hayIngreso()) {
  intentar(async () => {
    await mostrarConsultas();
    if (location.hash === "#consultas") document.getElementById("consultas").scrollIntoView();
  });
}
