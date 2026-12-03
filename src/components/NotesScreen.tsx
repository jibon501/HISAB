import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useHisab } from '../context/HisabContext';
import { Note } from '../types';
import { fmtDate } from '../utils/format';
import { ConfirmDialog, ModalShell } from './UiPrimitives';

const NoteDialog: React.FC<{
  initial: string;
  isNew: boolean;
  onDismiss: () => void;
  onSave: (text: string) => void;
  onDelete: () => void;
}> = ({ initial, isNew, onDismiss, onSave, onDelete }) => {
  const { toast } = useHisab();
  const [text, setText] = useState(initial);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <ModalShell onDismiss={onDismiss}>
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-3">
          {isNew ? 'নতুন নোট' : 'নোট'}
        </h3>
        <textarea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="লেখা"
          className="w-full p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-sm text-slate-900 dark:text-slate-100 outline-none groove-3d resize-y"
        />
        <div className="flex items-center justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={onDismiss}
            className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
          >
            বাতিল
          </button>
          {!isNew && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              মুছুন
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const t = text.trim();
              if (!t) toast('কিছু লিখুন');
              else onSave(t);
            }}
            className="btn-3d px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500"
          >
            সংরক্ষণ
          </button>
        </div>
      </ModalShell>

      {confirmDelete && (
        <ConfirmDialog
          title="নোট মুছবেন?"
          onConfirm={() => {
            setConfirmDelete(false);
            onDelete();
          }}
          onDismiss={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
};

export const NotesScreen: React.FC = () => {
  const { notes, addNote, updateNote, deleteNote } = useHisab();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);

  return (
    <div className="relative min-h-full pb-24">
      {notes.length === 0 ? (
        <div className="flex items-center justify-center py-28 text-sm text-slate-500 dark:text-slate-400">
          কোনো নোট নেই
        </div>
      ) : (
        <div className="p-3 space-y-2.5">
          {notes.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setEditing(n)}
              className="w-full text-left card-3d rounded-2xl p-3.5"
            >
              <p className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap line-clamp-4 leading-relaxed">
                {n.text}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2 tabular-nums">
                {fmtDate(n.date)}
              </p>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => setAdding(true)}
        aria-label="নতুন নোট"
        className="fixed bottom-16 right-4 z-30 w-14 h-14 rounded-2xl fab-3d text-white flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {adding && (
        <NoteDialog
          initial=""
          isNew
          onDismiss={() => setAdding(false)}
          onSave={(t) => {
            addNote(t);
            setAdding(false);
          }}
          onDelete={() => {}}
        />
      )}

      {editing && (
        <NoteDialog
          initial={editing.text}
          isNew={false}
          onDismiss={() => setEditing(null)}
          onSave={(t) => {
            updateNote(editing.id, t);
            setEditing(null);
          }}
          onDelete={() => {
            deleteNote(editing.id);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
};
