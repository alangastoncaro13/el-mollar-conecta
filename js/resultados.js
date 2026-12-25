// La tarjeta de una publicación de cualquier módulo. La usan el inicio y Explorar,
// con lo que devuelve la función "explorar" de la base.

const CATEGORIAS_POR_MODULO = { ayuda: CATEGORIAS_AYUDA, clasificados: CATEGORIAS_CLASIFICADOS, actividades: CATEGORIAS_ACTIVIDADES };

function categoriaDe({ modulo, categoria }) {
  return CATEGORIAS_POR_MODULO[modulo]?.find(({ id }) => id === categoria);
}

// tipo: qué es. dato: lo que más importa de cada una.
const RESUMENES = {
  viajes: ({ tipo, fecha, hora, dias }) => ({
    tipo: tipo === "ofrece" ? "Ofrecen viaje" : "Necesitan traslado",
    dato: dias.length ? `Varios días, ${horaCorta(hora)} h` : `${fechaLegible(fecha)}, ${horaCorta(hora)} h`,
  }),
  ayuda: ({ tipo, resumen }) => ({ tipo: tipo === "ofrece" ? "Ofrecen ayuda" : "Necesitan ayuda", dato: texto(resumen) }),
  clasificados: (ficha) => ({ tipo: TIPOS_CLASIFICADO[ficha.tipo].nombre, dato: `<strong>${precioLegible(ficha)}</strong>` }),
  actividades: ({ tipo, fecha, hora, resumen }) => ({
    tipo: MODALIDADES[tipo].nombre,
    dato: fecha ? `${fechaLegible(fecha)}, ${horaCorta(hora)} h` : texto(resumen),
  }),
};

function Resultado({ enlace, icono, color, foto, tipo, titulo, dato, pie = "" }) {
  return `<li class="resultado">
    ${foto ? `<img class="resultado__foto" src="${texto(foto)}" alt="" width="96" height="96" loading="lazy">` : `<span class="resultado__foto tono-${color}">${Icono(icono)}</span>`}
    <div class="resultado__datos">
      <p class="resultado__tipo">${tipo}</p>
      <h3><a href="${texto(enlace)}">${texto(titulo)}</a></h3>
      <p class="resultado__dato">${dato}</p>
      ${pie ? `<small>${pie}</small>` : ""}
    </div>
  </li>`;
}

function ResultadoPublicacion(ficha) {
  const modulo = MODULOS[ficha.modulo];
  const categoria = categoriaDe(ficha);
  return Resultado({
    ...RESUMENES[ficha.modulo](ficha),
    enlace: enlacePublicacion(ficha.modulo, ficha.id),
    icono: categoria?.icono || modulo.icono,
    color: modulo.color,
    foto: ficha.foto && direccionFoto(fotoGuardada(ficha.foto), LADO_MINIATURA, LADO_MINIATURA),
    titulo: ficha.titulo,
    pie: [categoria?.nombre, ficha.zona && texto(ficha.zona), ficha.propia ? "Tu publicación" : publicadaLegible(ficha.publicada)].filter(Boolean).join(" · "),
  });
}
