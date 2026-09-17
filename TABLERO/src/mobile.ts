/**
 * Mantiene un ancho legible para ejes y etiquetas en teléfono.
 * El desplazamiento pertenece a la gráfica; no se escala toda la página.
 * Cada frontend conserva su copia para poder desplegarse por separado.
 */
export function chartWidth(el: HTMLElement, fallback: number, minimum = 480): number {
  if (window.matchMedia('(max-width: 640px)').matches) {
    if (!el.parentElement?.classList.contains('mobile-chart-scroll')) {
      const scroll = document.createElement('div');
      scroll.className = 'mobile-chart-scroll';
      scroll.tabIndex = 0;
      scroll.setAttribute('role', 'region');
      scroll.setAttribute('aria-label', 'Gráfica con desplazamiento horizontal');
      el.before(scroll);
      scroll.appendChild(el);
    }
    el.classList.add('mobile-chart-canvas');
    el.style.setProperty('--mobile-chart-width', minimum + 'px');
    el.parentElement?.classList.toggle('has-overflow', el.clientWidth > el.parentElement.clientWidth);
  }
  return el.clientWidth || fallback;
}
