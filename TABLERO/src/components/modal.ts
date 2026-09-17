/**
 * Modal — a small panel over the page, for context that does not need to
 * occupy the layout permanently.
 *
 * One node is created on first use and reused: opening it again only
 * swaps the content. Closes with Escape, with the X, or by clicking the
 * backdrop.
 */

let root: HTMLDivElement | null = null;
let panel: HTMLDivElement | null = null;
let body: HTMLDivElement | null = null;
let lastTrigger: HTMLElement | null = null;

function build(): void {
  root = document.createElement("div");
  root.className = "modal-capa";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.hidden = true;
  root.innerHTML = `
    <div class="modal-panel">
      <button type="button" class="modal-x" aria-label="Cerrar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      <div class="modal-cuerpo"></div>
    </div>
  `;
  document.body.appendChild(root);

  panel = root.querySelector<HTMLDivElement>(".modal-panel")!;
  body = root.querySelector<HTMLDivElement>(".modal-cuerpo")!;

  root.querySelector<HTMLButtonElement>(".modal-x")!.addEventListener("click", closeModal);
  // el clic en el fondo cierra; dentro del panel, no
  root.addEventListener("click", (e) => {
    if (e.target === root) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root && !root.hidden) closeModal();
  });
}

export function openModal(html: string, trigger?: HTMLElement): void {
  if (!root) build();
  lastTrigger = trigger ?? null;
  body!.innerHTML = html;
  root!.hidden = false;
  // en el mismo cuadro no hay transicion: se pinta y despues se enciende
  requestAnimationFrame(() => root!.classList.add("abierto"));
  document.body.style.overflow = "hidden";
  window.setTimeout(() => panel!.querySelector<HTMLButtonElement>(".modal-x")?.focus(), 40);
}

export function closeModal(): void {
  if (!root || root.hidden) return;
  root.classList.remove("abierto");
  document.body.style.overflow = "";
  window.setTimeout(() => {
    root!.hidden = true;
    body!.innerHTML = "";
    lastTrigger?.focus();
  }, 200);
}

/**
 * Botón de información para la cabecera de una tarjeta.
 *
 * Monocromo a propósito: en una página llena de color por dato, un
 * control que también tuviera color competiría con la lectura.
 * Late en bucle porque lo que abre no está a la vista en ningún otro
 * sitio: si no se nota, ese texto se pierde.
 */
export function botonInfo(html: string, etiqueta: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "info-btn";
  b.setAttribute("aria-label", etiqueta);
  b.innerHTML = `
    <span class="info-pulso" aria-hidden="true"></span>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.6v.9" />
    </svg>
  `;
  b.addEventListener("click", () => openModal(html, b));
  return b;
}
