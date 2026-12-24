// Formularios para ofrecer y solicitar un viaje: campos, validación y lectura.
// Usan Campo() y Casilla() de componentes-directorio.js y las piezas de comunidad.js.

const OTRA_LOCALIDAD = "otra";

function CampoLocalidad(prefijo, nombre, etiqueta, elegida) {
  const id = `${prefijo}-${nombre}`;
  return `<div class="grupo-localidad">
    ${Campo({ id, etiqueta, control: `<select id="${id}" name="${nombre}" required>
      <option value="">Elegí una localidad</option>
      ${opciones([...LOCALIDADES.map((lugar) => [lugar, lugar]), [OTRA_LOCALIDAD, "Otra localidad"]], elegida)}
    </select>` })}
    <div data-si="${nombre}=${OTRA_LOCALIDAD}">
      ${Campo({ id: `${id}-otra`, etiqueta: "¿Cuál?", ayuda: "Solo la localidad, sin la dirección.", control: `<input id="${id}-otra" name="${nombre}Otra" maxlength="40" required data-publico aria-describedby="${id}-otra-ayuda">` })}
    </div>
  </div>`;
}

function CampoObservaciones(prefijo) {
  const id = `${prefijo}-observaciones`;
  return Campo({
    id,
    etiqueta: "Observaciones",
    opcional: true,
    ayuda: "Las ven todos. No escribas teléfonos, domicilios, patentes ni documentos.",
    control: `<textarea id="${id}" name="observaciones" rows="3" maxlength="240" data-publico aria-describedby="${id}-ayuda"></textarea>`,
  });
}

function CamposRecorrido(prefijo, { hora, ayudaFecha }) {
  const hoy = ahoraEnSalta().slice(0, 10);
  return `
    <div class="campos-dobles">
      ${CampoLocalidad(prefijo, "origen", "Origen", "El Mollar")}
      ${CampoLocalidad(prefijo, "destino", "Destino")}
      ${Campo({ id: `${prefijo}-fecha`, etiqueta: "Fecha", ayuda: ayudaFecha, control: `<input id="${prefijo}-fecha" name="fecha" type="date" min="${hoy}" required${ayudaFecha ? ` aria-describedby="${prefijo}-fecha-ayuda"` : ""}>` })}
      ${Campo({ id: `${prefijo}-hora`, etiqueta: hora, control: `<input id="${prefijo}-hora" name="hora" type="time" required>` })}
    </div>`;
}

function CamposOfrecer() {
  return `
    ${CamposRecorrido("ofrecer", { hora: "Horario aproximado de salida", ayudaFecha: "En un viaje recurrente, es el día desde el que empieza." })}
    ${Campo({ id: "ofrecer-lugares", etiqueta: "Lugares disponibles", ayuda: "Sin contar a quien conduce.", control: `<select id="ofrecer-lugares" name="lugares" required aria-describedby="ofrecer-lugares-ayuda">${opciones([1, 2, 3, 4, 5, 6].map((n) => [String(n), String(n)]), "1")}</select>` })}
    ${GrupoOpciones("Trayecto", "trayecto", [["ida", "Solo ida"], ["vuelta", "Ida y vuelta"]])}
    <div data-si="trayecto=vuelta">
      ${Campo({ id: "ofrecer-regreso", etiqueta: "Horario estimado de regreso", ayuda: "El mismo día.", control: '<input id="ofrecer-regreso" name="horaRegreso" type="time" required aria-describedby="ofrecer-regreso-ayuda">' })}
    </div>
    ${GrupoOpciones("Frecuencia", "frecuencia", [["ocasional", "Ocasional"], ["recurrente", "Recurrente"]])}
    <fieldset data-si="frecuencia=recurrente">
      <legend>Días de la semana</legend>
      <p class="campo__ayuda">La publicación se muestra durante ${VIGENCIA_RECURRENTE} días desde la fecha de inicio.</p>
      <div class="opciones">${[1, 2, 3, 4, 5, 6, 0].map((dia) => Casilla({ nombre: "dias", valor: dia, etiqueta: DIAS_SEMANA[dia] })).join("")}</div>
    </fieldset>
    ${GrupoOpciones("Equipaje", "equipaje", Object.entries(EQUIPAJE))}
    <fieldset>
      <legend>Ayuda vecinal <span class="campo__opcional">(opcional)</span></legend>
      ${Casilla({ nombre: "aceptaMandados", etiqueta: "Si me queda cómodo, puedo hacer algún mandado en el camino." })}
      <p class="campo__ayuda">Es voluntario y sin pago. Decidís cada pedido y podés decir que no.</p>
    </fieldset>
    ${CampoObservaciones("ofrecer")}
    <fieldset disabled class="no-habilitado">
      <legend>Gastos del traslado</legend>
      ${Casilla({ nombre: "compartirGastos", etiqueta: "Compartir gastos entre quienes viajan" })}
      <p class="campo__ayuda">No habilitado. Antes hay que verificar la normativa y las condiciones del seguro. Nunca habrá tarifas ni pagos en la plataforma.</p>
    </fieldset>
    <div>
      ${Casilla({ nombre: "licencia", etiqueta: "Tengo licencia de conducir y seguro vigentes, y son mi responsabilidad.", requerida: true })}
      ${Casilla({ nombre: "condiciones", etiqueta: 'Leí las <a class="enlace" href="#condiciones">condiciones de uso</a> y no ofrezco transporte comercial.', requerida: true })}
    </div>`;
}

function CamposSolicitar() {
  return `
    ${CamposRecorrido("solicitar", { hora: "Horario deseado" })}
    <div class="campos-dobles">
      ${Campo({ id: "solicitar-flexibilidad", etiqueta: "Flexibilidad horaria", control: `<select id="solicitar-flexibilidad" name="flexibilidad" required>${opciones(Object.entries(FLEXIBILIDAD))}</select>` })}
      ${Campo({ id: "solicitar-pasajeros", etiqueta: "Cantidad de pasajeros", control: `<select id="solicitar-pasajeros" name="pasajeros" required>${opciones([1, 2, 3, 4, 5, 6].map((n) => [String(n), String(n)]), "1")}</select>` })}
    </div>
    ${GrupoOpciones("¿Necesitás regreso?", "trayecto", [["ida", "No, solo ida"], ["vuelta", "Sí, ida y vuelta"]])}
    ${CampoObservaciones("solicitar")}
    ${Casilla({ nombre: "condiciones", etiqueta: 'Leí las <a class="enlace" href="#condiciones">condiciones de uso</a>.', requerida: true })}`;
}

function leerViaje(formulario, tipo) {
  const datos = new FormData(formulario);
  const localidad = (nombre) => {
    const elegida = datos.get(nombre);
    return elegida === OTRA_LOCALIDAD ? (datos.get(`${nombre}Otra`) || "").trim() : elegida;
  };
  const comunes = {
    tipo,
    origen: localidad("origen"),
    destino: localidad("destino"),
    fecha: datos.get("fecha"),
    hora: datos.get("hora"),
    idaVuelta: datos.get("trayecto") === "vuelta",
    observaciones: datos.get("observaciones").trim(),
  };
  if (tipo === "necesita") {
    return { ...comunes, flexibilidad: datos.get("flexibilidad"), pasajeros: Number(datos.get("pasajeros")) };
  }
  return {
    ...comunes,
    lugares: Number(datos.get("lugares")),
    horaRegreso: datos.get("horaRegreso") || "",
    dias: datos.getAll("dias").map(Number),
    equipaje: datos.get("equipaje"),
    aceptaMandados: datos.has("aceptaMandados"),
  };
}

// Pasa un viaje existente al formulario para editarlo.
function completarViaje(formulario, viaje) {
  const { elements } = formulario;
  ["origen", "destino"].forEach((campo) => {
    const conocida = LOCALIDADES.includes(viaje[campo]);
    elements[campo].value = conocida ? viaje[campo] : OTRA_LOCALIDAD;
    elements[`${campo}Otra`].value = conocida ? "" : viaje[campo];
  });
  if (viaje.fecha < elements.fecha.min) elements.fecha.min = viaje.fecha;
  elements.fecha.value = viaje.fecha;
  elements.hora.value = viaje.hora;
  elements.trayecto.value = viaje.idaVuelta ? "vuelta" : "ida";
  elements.observaciones.value = viaje.observaciones;
  if (viaje.tipo === "necesita") {
    elements.flexibilidad.value = viaje.flexibilidad;
    elements.pasajeros.value = String(viaje.pasajeros);
    return;
  }
  elements.lugares.value = String(viaje.lugares);
  elements.horaRegreso.value = viaje.horaRegreso;
  elements.frecuencia.value = viaje.dias.length ? "recurrente" : "ocasional";
  elements.dias.forEach((dia) => { dia.checked = viaje.dias.includes(Number(dia.value)); });
  elements.equipaje.value = viaje.equipaje;
  elements.aceptaMandados.checked = viaje.aceptaMandados;
}

// Suma las reglas que el navegador no conoce. Devuelve true si está todo bien;
// si no, el navegador señala el primer campo con error.
function validarViaje(formulario, tipo) {
  const campo = (nombre) => formulario.elements[nombre];
  const viaje = leerViaje(formulario, tipo);
  const error = (control, mensaje) => control.setCustomValidity(mensaje);

  formulario.querySelectorAll("[data-publico]").forEach((control) => {
    const vacio = control.required && !control.disabled && !control.value.trim();
    error(control, vacio ? "Completá este campo." : datoNoPermitido(control.value));
  });

  const mismoLugar = viaje.origen && normalizar(viaje.origen) === normalizar(viaje.destino || "");
  error(campo("destino"), mismoLugar ? "El destino tiene que ser distinto del origen." : "");

  const recurrente = tipo === "ofrece" && campo("frecuencia").value === "recurrente";
  const yaPaso = !recurrente && viaje.fecha && viaje.hora && `${viaje.fecha}T${viaje.hora}` <= ahoraEnSalta();
  error(campo("hora"), yaPaso ? "Ese horario ya pasó." : "");

  if (tipo === "ofrece") {
    const regresoTemprano = viaje.horaRegreso && viaje.horaRegreso <= viaje.hora;
    error(campo("horaRegreso"), regresoTemprano ? "El regreso tiene que ser después de la salida." : "");
    error(campo("dias")[0], recurrente && !viaje.dias.length ? "Elegí al menos un día." : "");
  }
  return formulario.reportValidity();
}
