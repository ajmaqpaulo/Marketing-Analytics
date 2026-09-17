/**
 * Marcar una parte de una gráfica.
 *
 * Mismo gesto que en la tabla del Plan de Acción: se pulsa una parte y
 * esa queda encendida mientras el resto de SU gráfica se apaga. Se
 * pueden marcar varias —cada clic suma una, volver a pulsarla la
 * quita— y un clic fuera de cualquier gráfica lo apaga todo.
 *
 * Apagar lo demás, y no solo encender lo marcado, es lo que hace que
 * sirva: en un enjambre de 2,205 puntos o en una tabla de quince
 * barras, encender una sin bajar el resto no la separa de nada.
 *
 * Cada gráfica es independiente: marcar un segmento en el radar no
 * apaga nada del mapa de calor. Lo único global es el clic fuera.
 *
 * Qué se puede marcar lo decide cada gráfica poniendo la clase
 * `marcable` en el elemento —o en el grupo, si la parte son varias
 * cosas juntas, como una barra con sus dos etiquetas—. Aquí no se sabe
 * nada de puntos, celdas ni barras: solo de marcables.
 */

const CLASE_MARCABLE = "marcable";
const CLASE_MARCADA  = "marcada";
/** Va en el <svg>: es la que dispara el apagado en el CSS. */
const CLASE_ACTIVA   = "con-marcado";

/** Los lienzos que tienen algo marcado ahora mismo. */
const activos = new Set<SVGSVGElement>();

/**
 * Enciende el marcado en una gráfica ya dibujada.
 *
 * Se llama después de pintar, y se puede llamar otra vez sobre la misma
 * gráfica redibujada sin acumular oyentes: el oyente va en el <svg>, y
 * al redibujar la gráfica ese nodo se reemplaza junto con todo.
 */
export function habilitarMarcado(container: HTMLElement): void {
  // Todos los lienzos, no el primero: "Gasto por categoría" son seis
  // graficas pequeñas dentro de una sola tarjeta, y cada una es un
  // <svg> aparte.
  container.querySelectorAll("svg").forEach(prepararLienzo);
}

function prepararLienzo(svg: SVGSVGElement): void {
  svg.addEventListener("click", (e) => {
    const parte = (e.target as Element).closest?.("." + CLASE_MARCABLE);
    if (!parte) return;
    e.stopPropagation();          // que no llegue al reseteo de fuera

    parte.classList.toggle(CLASE_MARCADA);

    const quedan = svg.querySelectorAll("." + CLASE_MARCADA).length > 0;
    svg.classList.toggle(CLASE_ACTIVA, quedan);
    if (quedan) activos.add(svg);
    else activos.delete(svg);
  });

  // el cursor avisa de que se puede pulsar
  svg.querySelectorAll<SVGElement>("." + CLASE_MARCABLE).forEach((el) => {
    el.style.cursor = "pointer";
  });
}

/** Apaga el marcado de todas las gráficas. */
export function limpiarMarcado(): void {
  for (const svg of activos) {
    svg.classList.remove(CLASE_ACTIVA);
    svg.querySelectorAll("." + CLASE_MARCADA)
      .forEach((el) => el.classList.remove(CLASE_MARCADA));
  }
  activos.clear();
}

/**
 * Un clic fuera de cualquier gráfica apaga todo.
 *
 * Se registra una sola vez en el documento. No guarda referencias a
 * ningún nodo: mira si el clic cayó dentro de algún <svg> con marcado,
 * que es lo único que importa y no envejece cuando la página se
 * redibuja.
 */
let escuchaPuesta = false;
export function escucharClicFueraDeGraficas(): void {
  if (escuchaPuesta) return;
  escuchaPuesta = true;
  document.addEventListener("click", (e) => {
    if (activos.size === 0) return;
    const dentro = (e.target as Element)?.closest?.("svg.chart-svg");
    if (dentro && activos.has(dentro as SVGSVGElement)) return;
    limpiarMarcado();
  });
}
