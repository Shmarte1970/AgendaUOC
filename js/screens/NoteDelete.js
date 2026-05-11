/**
 * Gestiona el modal de confirmación de eliminación de nota.
 */
export class NoteDelete {
  constructor() {
    this._overlayEl = document.getElementById('delete-modal-overlay');
    this._msgEl     = document.getElementById('delete-modal-msg');
    this._btnCancel = document.getElementById('btn-cancel-delete');
    this._btnConfirm= document.getElementById('btn-confirm-delete');
    this._callback  = null;
  }

  /**
   * Muestra el modal pidiendo confirmación para eliminar la nota.
   * @param {Note}     note
   * @param {Function} callback  fn(confirmed: boolean)
   */
  show(note, callback) {
    this._callback = callback;
    this._msgEl.innerHTML = `Se va a eliminar la nota "<strong>${this._esc(note.name || 'Sin nombre')}</strong>". Esta acción no se puede deshacer.`;
    this._overlayEl.classList.remove('hidden');
    this._attach();
  }

  hide() {
    this._overlayEl.classList.add('hidden');
    this._detach();
  }

  /* ══════════════════════════════════════════
     Eventos
  ══════════════════════════════════════════ */

  _attach() {
    this._onCancel  = () => { this.hide(); this._callback?.(false); };
    this._onConfirm = () => { this.hide(); this._callback?.(true); };
    this._onOverlay = (e) => { if (e.target === this._overlayEl) this._onCancel(); };

    this._btnCancel.addEventListener('click',   this._onCancel);
    this._btnConfirm.addEventListener('click',  this._onConfirm);
    this._overlayEl.addEventListener('click',   this._onOverlay);
  }

  _detach() {
    this._btnCancel?.removeEventListener('click',  this._onCancel);
    this._btnConfirm?.removeEventListener('click', this._onConfirm);
    this._overlayEl?.removeEventListener('click',  this._onOverlay);
  }

  _esc(text) {
    return String(text ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
