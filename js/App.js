import { StorageAPI } from './StorageAPI.js';
import { Note }       from './Note.js';
import { NoteList }   from './screens/NoteList.js';
import { NoteDetail } from './screens/NoteDetail.js';
import { NoteDelete } from './screens/NoteDelete.js';

/**
 * Controlador principal de la aplicación.
 * Coordina navegación, estado en memoria y persistencia.
 */
export class App {
  constructor() {
    this._notes      = [];
    this._noteList   = new NoteList(document.getElementById('screen-list'));
    this._noteDetail = new NoteDetail(document.getElementById('screen-detail'));
    this._noteDelete = new NoteDelete();
  }

  init() {
    try {
      this._notes = StorageAPI.loadAll();
    } catch (err) {
      console.error('App.init — error al cargar notas:', err);
      this._notes = [];
    }
    this._listenEvents();
    this._showList();
  }

  /* ══════════════════════════════════════════
     Eventos globales
  ══════════════════════════════════════════ */

  _listenEvents() {
    document.addEventListener('new-note',        ()  => this._createNote());
    document.addEventListener('edit-note',       (e) => this._editNote(e.detail.id));
    document.addEventListener('delete-note',     (e) => this._confirmDelete(e.detail.id));
    document.addEventListener('save-note',       (e) => this._saveNote(e.detail.note));
    document.addEventListener('discard-changes', ()  => this._backToList());
  }

  /* ══════════════════════════════════════════
     Navegación
  ══════════════════════════════════════════ */

  _showList() {
    this._noteDetail.hide();
    this._noteList.show(this._notes);
  }

  _showDetail(note, isNew) {
    this._noteList.hide();
    this._noteDetail.show(note, isNew);
  }

  _backToList() {
    this._noteDetail.hide();
    this._showList();
  }

  /* ══════════════════════════════════════════
     CRUD
  ══════════════════════════════════════════ */

  _createNote() {
    const note        = new Note();
    note.date_created = new Date().toISOString();
    note.date_updated = note.date_created;
    this._showDetail(note, true);
  }

  _editNote(id) {
    const original = this._notes.find(n => n.id === id);
    if (!original) return;
    this._showDetail(original.clone(), false);
  }

  _confirmDelete(id) {
    const note = this._notes.find(n => n.id === id) ?? { id, name: 'esta nota' };
    this._noteDelete.show(note, (confirmed) => {
      if (confirmed) this._deleteNote(id);
    });
  }

  _deleteNote(id) {
    this._notes = this._notes.filter(n => n.id !== id);
    try {
      StorageAPI.saveAll(this._notes);
    } catch (err) {
      alert(err.message);
    }
    this._backToList();
  }

  _saveNote(note) {
    try {
      if (!note.id) note.id = StorageAPI.getNextId();

      const idx = this._notes.findIndex(n => n.id === note.id);
      if (idx >= 0) {
        this._notes[idx] = note;
      } else {
        this._notes.push(note);
      }

      StorageAPI.saveAll(this._notes);
      this._backToList();
    } catch (err) {
      alert(`Error al guardar la nota: ${err.message}`);
    }
  }
}
