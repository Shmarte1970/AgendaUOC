/**
 * Settings.js
 * Modal de configuración de fondo del listado de notas.
 * Animación: rotate & scale al abrir.
 * El usuario elige entre las 6 imágenes de la carpeta img/.
 * La selección se persiste en localStorage.
 */

const STORAGE_KEY = 'notes_app_bg';
const DEFAULT_BG  = 'img/imagen2BN.jpg';

/* Las 6 imágenes disponibles en /img/ (3 columnas × 2 filas) */
const BACKGROUNDS = [
  { id: 'imagen2', label: 'Fondo 1', src: 'img/imagen2BN.jpg' },
  { id: 'imagen3', label: 'Fondo 2', src: 'img/imagen3BN.jpg' },
  { id: 'imagen4', label: 'Fondo 3', src: 'img/imagen4BN.jpg' },
  { id: 'imagen5', label: 'Fondo 4', src: 'img/imagen5BN.jpg' },
  { id: 'imagen6', label: 'Fondo 5', src: 'img/imagen6BN.jpg' },
  { id: 'imagen7', label: 'Fondo 6', src: 'img/imagen7BN.jpg' },
];

class Settings {
  constructor() {
    this._modal    = document.getElementById('settings-modal');
    this._grid     = document.getElementById('bg-options-grid');
    this._btnOpen  = document.getElementById('btn-open-settings');
    this._bgArea   = document.getElementById('notes-bg-area');

    this._currentBg = localStorage.getItem(STORAGE_KEY) ?? DEFAULT_BG;

    this._applyBackground(this._currentBg);
    this._renderGrid();
    this._bindEvents();
  }

  /* ══════════════════════════════════════════
     Eventos
  ══════════════════════════════════════════ */

  _bindEvents() {
    /* Abrir modal — botón ⚙️ */
    this._btnOpen.addEventListener('click', () => {
      this._renderGrid();
      this._modal.classList.remove('closing');   // por si quedó de antes
      this._modal.classList.add('active');
    });

    /* Cerrar SOLO con la X — animación inversa */
    this._modal.querySelector('[data-close="settings-modal"]')
      .addEventListener('click', () => this._closeWithAnimation());
  }

  _closeWithAnimation() {
    const inner = this._modal.querySelector('.modal-inner');
    this._modal.classList.add('closing');

    /* Cuando termina la animación de cierre, ocultamos el modal */
    inner.addEventListener('animationend', () => {
      this._modal.classList.remove('active', 'closing');
    }, { once: true });
  }

  /* ══════════════════════════════════════════
     Grid de opciones (3 × 2)
  ══════════════════════════════════════════ */

  _renderGrid() {
    this._grid.innerHTML = BACKGROUNDS.map(({ id, label, src }) => {
      const isActive = src === this._currentBg;
      return `
        <div
          class="bg-option${isActive ? ' active' : ''}"
          data-src="${src}"
          role="button"
          tabindex="0"
          title="${label}"
          aria-label="${label}${isActive ? ' (seleccionado)' : ''}"
        >
          <img src="${src}" alt="${label}" loading="lazy">
          <span class="bg-option-check" aria-hidden="true">✓</span>
        </div>`;
    }).join('');

    /* Eventos de selección */
    this._grid.querySelectorAll('.bg-option').forEach(el => {
      el.addEventListener('click',   () => this._select(el.dataset.src));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') this._select(el.dataset.src);
      });
    });
  }

  /* ══════════════════════════════════════════
     Seleccionar fondo
  ══════════════════════════════════════════ */

  _select(src) {
    this._currentBg = src;
    localStorage.setItem(STORAGE_KEY, src);
    this._applyBackground(src);
    this._renderGrid();
    /* Feedback visual del tick y luego cierra con animación inversa */
    setTimeout(() => this._closeWithAnimation(), 350);
  }

  _applyBackground(src) {
    if (this._bgArea) {
      this._bgArea.style.backgroundImage = `url('${src}')`;
    }
  }
}

/* ── Arrancar al cargar el DOM ─────────── */
document.addEventListener('DOMContentLoaded', () => new Settings());
