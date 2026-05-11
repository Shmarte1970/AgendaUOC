import { BlockHeading }   from '../blocks/BlockHeading.js';
import { BlockParagraph } from '../blocks/BlockParagraph.js';
import { BlockImage }     from '../blocks/BlockImage.js';
import { BlockEditor }    from './BlockEditor.js';

/**
 * Gestiona la pantalla de creación y edición de una nota.
 * Trabaja siempre con un clon de la nota para no afectar al original
 * hasta que el usuario guarde explícitamente.
 */
export class NoteDetail {
  constructor(containerEl) {
    this._container    = containerEl;
    this._nameEl       = document.getElementById('note-name-input');
    this._blocksEl     = document.getElementById('blocks-area');
    this._menuEl       = document.getElementById('note-menu-dropdown');
    this._btnMenu      = document.getElementById('btn-detail-menu');
    this._btnSave      = document.getElementById('btn-save-note');
    this._btnDiscard   = document.getElementById('btn-discard-changes');
    this._btnDelete    = document.getElementById('btn-delete-note-detail');
    this._btnBack      = document.getElementById('btn-back');
    this._editor       = new BlockEditor();
    this._note         = null;
    this._isNew        = false;
    this._dragSrcIdx   = null;
  }

  /**
   * Muestra la pantalla con la nota (clon).
   * @param {Note}    note
   * @param {boolean} isNew
   */
  show(note, isNew) {
    this._container.classList.remove('hidden');
    this._note  = note;
    this._isNew = isNew;

    // Mostrar / ocultar opción de eliminar
    this._isNew
      ? this._btnDelete.classList.add('hidden')
      : this._btnDelete.classList.remove('hidden');

    this._renderNote();
    this._attach();
  }

  hide() {
    this._container.classList.add('hidden');
    this._menuEl.classList.add('hidden');
    this._detach();
  }

  /* ══════════════════════════════════════════
     Render
  ══════════════════════════════════════════ */

  _renderNote() {
    // Nombre en el header
    this._nameEl.textContent = this._note.name ?? '';
    // Bloques
    this._renderBlocks();
  }

  _renderBlocks() {
    if (!this._note.blocks.length) {
      this._blocksEl.innerHTML = `
        <div class="blocks-empty">
          <div class="blocks-empty-icon">✏️</div>
          <p>La nota está vacía.<br>Usa la barra inferior para añadir bloques.</p>
        </div>`;
      return;
    }

    this._blocksEl.innerHTML = this._note.blocks
      .map((block, i) => this._tplWrapper(block, i))
      .join('');

    this._attachDrag();
  }

  _tplWrapper(block, index) {
    return `
      <div class="block-wrapper" draggable="true" data-index="${index}">
        <span class="block-drag-handle" title="Arrastrar para reordenar" aria-hidden="true">⠿</span>
        <div class="block-content-area" data-index="${index}">
          ${block.render()}
        </div>
      </div>`;
  }

  /* ══════════════════════════════════════════
     Drag & Drop (reordenar bloques)
  ══════════════════════════════════════════ */

  _attachDrag() {
    this._blocksEl.querySelectorAll('.block-wrapper').forEach(el => {
      el.addEventListener('dragstart', this._onDragStart.bind(this));
      el.addEventListener('dragover',  this._onDragOver.bind(this));
      el.addEventListener('dragleave', this._onDragLeave.bind(this));
      el.addEventListener('drop',      this._onDrop.bind(this));
      el.addEventListener('dragend',   this._onDragEnd.bind(this));
    });
  }

  _onDragStart(e) {
    this._dragSrcIdx = parseInt(e.currentTarget.dataset.index, 10);
    e.dataTransfer.effectAllowed = 'move';
    e.currentTarget.classList.add('dragging');
  }

  _onDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('drag-over');
  }

  _onDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
  }

  _onDrop(e) {
    e.preventDefault();
    const dropIdx = parseInt(e.currentTarget.dataset.index, 10);
    e.currentTarget.classList.remove('drag-over');

    if (this._dragSrcIdx !== null && this._dragSrcIdx !== dropIdx) {
      const [moved] = this._note.blocks.splice(this._dragSrcIdx, 1);
      this._note.blocks.splice(dropIdx, 0, moved);
      this._renderBlocks();
    }
    this._dragSrcIdx = null;
  }

  _onDragEnd(e) {
    e.currentTarget.classList.remove('dragging', 'drag-over');
    this._dragSrcIdx = null;
  }

  /* ══════════════════════════════════════════
     Eventos de UI
  ══════════════════════════════════════════ */

  _attach() {
    // Menú de 3 puntos
    this._onMenuToggle = (e) => {
      e.stopPropagation();
      this._menuEl.classList.toggle('hidden');
    };
    this._onDocClick = () => this._menuEl.classList.add('hidden');
    this._onSave     = () => { this._menuEl.classList.add('hidden'); this._save(); };
    this._onDiscard  = () => { this._menuEl.classList.add('hidden'); this._emit('discard-changes'); };
    this._onDelete   = () => { this._menuEl.classList.add('hidden'); this._emit('delete-note', { id: this._note.id }); };

    // Botones de añadir bloque (toolbar)
    this._onAddBlock = (e) => {
      const btn = e.target.closest('.btn-add-block');
      if (btn) this._addBlock(btn.dataset.type);
    };

    // Clic sobre un bloque → editar
    this._onBlockClick = (e) => {
      if (e.target.closest('.block-drag-handle')) return;
      const area = e.target.closest('.block-content-area');
      if (area) this._editBlock(parseInt(area.dataset.index, 10));
    };

    this._onBack = () => this._emit('discard-changes');

    this._btnMenu.addEventListener('click',    this._onMenuToggle);
    this._btnBack.addEventListener('click',    this._onBack);
    document.addEventListener('click',         this._onDocClick);
    this._btnSave.addEventListener('click',    this._onSave);
    this._btnDiscard.addEventListener('click', this._onDiscard);
    this._btnDelete.addEventListener('click',  this._onDelete);

    // Toolbar está dentro del screen-detail
    this._container.addEventListener('click',  this._onAddBlock);
    this._blocksEl.addEventListener('click',   this._onBlockClick);
  }

  _detach() {
    this._btnMenu?.removeEventListener('click',    this._onMenuToggle);
    this._btnBack?.removeEventListener('click',    this._onBack);
    document.removeEventListener('click',          this._onDocClick);
    this._btnSave?.removeEventListener('click',    this._onSave);
    this._btnDiscard?.removeEventListener('click', this._onDiscard);
    this._btnDelete?.removeEventListener('click',  this._onDelete);
    this._container?.removeEventListener('click',  this._onAddBlock);
    this._blocksEl?.removeEventListener('click',   this._onBlockClick);
  }

  /* ══════════════════════════════════════════
     Lógica de bloques
  ══════════════════════════════════════════ */

  _addBlock(type) {
    let block;
    switch (type) {
      case 'heading':   block = new BlockHeading();   break;
      case 'paragraph': block = new BlockParagraph(); break;
      case 'image':     block = new BlockImage();     break;
      default: return;
    }
    this._note.addBlock(block);
    this._editBlock(this._note.blocks.length - 1);
  }

  _editBlock(index) {
    const block = this._note.blocks[index];

    this._editor.open(block, (updated) => {
      if (updated === null) {
        // Cancelado: si el bloque no tiene contenido (recién añadido), lo eliminamos
        if (!block.content) {
          this._note.removeBlock(index);
        }
      }
      // Si updated !== null, el bloque ya fue modificado en el editor (mismo objeto)
      this._renderBlocks();
    });
  }

  /* ══════════════════════════════════════════
     Guardar nota
  ══════════════════════════════════════════ */

  _save() {
    try {
      const name = this._nameEl.textContent.trim();
      if (!name) {
        this._nameEl.focus();
        this._nameEl.classList.add('input-error');
        setTimeout(() => this._nameEl.classList.remove('input-error'), 1500);
        alert('El nombre de la nota es obligatorio.');
        return;
      }

      this._note.name         = name;
      this._note.date_updated = new Date().toISOString();
      if (!this._note.date_created) {
        this._note.date_created = this._note.date_updated;
      }

      this._emit('save-note', { note: this._note });
    } catch (err) {
      console.error('NoteDetail._save error:', err);
    }
  }

  /* ══════════════════════════════════════════
     Utilidades
  ══════════════════════════════════════════ */

  _emit(name, detail = {}) {
    document.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }));
  }
}
