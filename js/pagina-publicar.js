// Formulario de solicitud. Solo interfaz: no envía ni guarda ningún dato.
//
// Para habilitarlo hace falta un servicio que reciba las solicitudes y las deje
// pendientes hasta que la administración las apruebe.

const opcionesCategoria = CATEGORIAS.map(({ id, nombre }) => `<option value="${texto(id)}">${texto(nombre)}</option>`).join("");

const CAMPOS = [
  { id: "nombre", etiqueta: "Nombre del emprendimiento", control: '<input id="nombre" name="nombre" required maxlength="80">' },
  { id: "responsable", etiqueta: "Responsable", ayuda: "Nombre y apellido de quien presenta la solicitud.", control: '<input id="responsable" name="responsable" autocomplete="name" aria-describedby="responsable-ayuda" required maxlength="80">' },
  { id: "categoria", etiqueta: "Categoría", control: `<select id="categoria" name="categoria" required><option value="">Elegí una categoría</option>${opcionesCategoria}</select>` },
  { id: "descripcion", etiqueta: "Descripción", ayuda: "Contá en pocas líneas qué hacés.", control: '<textarea id="descripcion" name="descripcion" rows="4" aria-describedby="descripcion-ayuda" required maxlength="600"></textarea>' },
  { id: "ofrece", etiqueta: "Productos o servicios", ayuda: "Escribí uno por línea.", control: '<textarea id="ofrece" name="ofrece" rows="4" aria-describedby="ofrece-ayuda" required maxlength="600"></textarea>' },
  { id: "contacto", etiqueta: "Teléfono o correo de contacto", control: '<input id="contacto" name="contacto" required maxlength="120">' },
  { id: "web", etiqueta: "Página web", opcional: true, control: '<input id="web" name="web" type="url" inputmode="url" placeholder="https://">' },
  { id: "imagen", etiqueta: "Imagen", opcional: true, ayuda: "Una foto propia o que tengas permiso para usar.", control: '<input id="imagen" name="imagen" type="file" accept="image/*" aria-describedby="imagen-ayuda">' },
];

const DATOS_PUBLICABLES = [
  { valor: "comerciales", etiqueta: "Nombre, categoría, descripción y productos o servicios" },
  { valor: "responsable", etiqueta: "Nombre del responsable" },
  { valor: "contacto", etiqueta: "Teléfono o correo de contacto" },
  { valor: "web", etiqueta: "Página web" },
  { valor: "imagen", etiqueta: "Imagen" },
];

mostrar("volver-icono", Icono("arrow-left"));
mostrar("aviso-envio-icono", Icono("info"));
mostrar("campos", CAMPOS.map(Campo).join(""));
mostrar("datos-publicables", DATOS_PUBLICABLES.map((dato) => Casilla({ nombre: "publicar", ...dato })).join(""));
mostrar("autorizacion", Casilla({
  nombre: "autorizacion",
  etiqueta: "Autorizo a El Mollar Conecta a publicar los datos comerciales que seleccioné.",
  requerida: true,
}));

document.getElementById("solicitud").addEventListener("submit", (evento) => evento.preventDefault());
