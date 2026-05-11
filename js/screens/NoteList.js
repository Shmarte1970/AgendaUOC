/**
 * Gestiona la pantalla de listado de notas.
 * Emite eventos personalizados hacia arriba para que App los gestione.
 */
export class NoteList {
  constructor(containerEl) {
    this._container = containerEl;
    this._listEl    = document.getElementById('notes-list');
    this._emptyEl   = document.getElementById('empty-state');
    this._btnNew    = document.getElementById('btn-new-note');
    this._btnFirst  = document.getElementById('btn-first-note');
  }

  /** Muestra la pantalla con las notas recibidas. */
  show(notes) {
    this._container.classList.remove('hidden');
    this._notes = notes;
    this._render();
    this._attach();
  }

  hide() {
    this._container.classList.add('hidden');
    this._detach();
  }

  /* ══════════════════════════════════════════
     Render
  ══════════════════════════════════════════ */

  _render() {
    if (!this._notes.length) {
      this._listEl.innerHTML = '';
      this._emptyEl.classList.remove('hidden');
      return;
    }

    this._emptyEl.classList.add('hidden');

    // Ordenar por date_updated descendente (más reciente primero)
    const sorted = [...this._notes].sort(
      (a, b) => new Date(b.date_updated) - new Date(a.date_updated)
    );

    this._listEl.innerHTML = sorted.map(n => this._tplItem(n)).join('');
  }

  _tplItem(note) {
    const date  = note.date_updated
      ? new Date(note.date_updated).toLocaleDateString('es-ES', {
          day: '2-digit', month: '2-digit', year: 'numeric'
        })
      : '';
    const name  = this._esc(note.name) || '<em style="color:var(--text-sub)">Sin nombre</em>';
    const count = note.blocks.length;
    const label = count === 1 ? '1 bloque' : `${count} bloques`;

    // Color de acento de la tarjeta según el estilo guardado
    const accentBg    = note.style?.bgColor && note.style.bgColor !== 'transparent'
      ? note.style.bgColor : null;
    const accentColor = note.style?.color ?? '#111827';
    const accentFont  = note.style?.font  ?? 'Inter';

    const nameStyle = `
      font-family:'${accentFont}',sans-serif;
      color:${accentColor};
      ${accentBg ? `background:${accentBg};padding:1px 6px;border-radius:4px;` : ''}
    `.replace(/\s+/g, ' ').trim();

    // Snippet del cuerpo (extraer texto plano por si el cuerpo tiene HTML enriquecido)
    const bodyText = note.body
      ? new DOMParser().parseFromString(note.body, 'text/html').body.textContent ?? ''
      : '';
    const snippet = bodyText
      ? `<div class="note-item-snippet">${this._esc(bodyText.slice(0, 60))}${bodyText.length > 60 ? '…' : ''}</div>`
      : '';

    return `
      <li class="note-item" data-id="${note.id}" role="button" tabindex="0" aria-label="Abrir ${this._esc(note.name)}">
        <div class="note-item-info">
          <div class="note-item-date">${date}</div>
          <div class="note-item-name" style="${nameStyle}">${name}</div>
          ${snippet}
        </div>
        <button
          class="btn-delete-note-item"
          data-id="${note.id}"
          title="Eliminar nota"
          aria-label="Eliminar ${this._esc(note.name)}"
        >🗑</button>
      </li>`;
  }

  /* ══════════════════════════════════════════
     Eventos
  ══════════════════════════════════════════ */

  _attach() {
    this._onNew   = () => this._emit('new-note');
    this._onClick = (e) => {
      // Eliminar
      const delBtn = e.target.closest('.btn-delete-note-item');
      if (delBtn) {
        e.stopPropagation();
        this._emit('delete-note', { id: delBtn.dataset.id });
        return;
      }
      // Abrir
      const item = e.target.closest('.note-item');
      if (item) this._emit('edit-note', { id: item.dataset.id });
    };
    this._onKeydown = (e) => {
      if (e.key === 'Enter') {
        const item = e.target.closest('.note-item');
        if (item) this._emit('edit-note', { id: item.dataset.id });
      }
    };

    this._btnNew.addEventListener('click',   this._onNew);
    this._btnFirst.addEventListener('click', this._onNew);
    this._listEl.addEventListener('click',   this._onClick);
    this._listEl.addEventListener('keydown', this._onKeydown);
  }

  _detach() {
    this._btnNew?.removeEventListener('click',   this._onNew);
    this._btnFirst?.removeEventListener('click', this._onNew);
    this._listEl?.removeEventListener('click',   this._onClick);
    this._listEl?.removeEventListener('keydown', this._onKeydown);
  }

  _emit(name, detail = {}) {
    document.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }));
  }

  _esc(text) {
    return String(text ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
