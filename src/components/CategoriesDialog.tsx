import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useHisab } from '../context/HisabContext';
import { Category } from '../types';
import { ConfirmDialog, FormDialog, ModalShell, TextInput } from './UiPrimitives';

interface NameInputState {
  id: number | null;
  kind: 'expense' | 'income';
  text: string;
}

export const CategoriesDialog: React.FC<{ onDismiss: () => void }> = ({ onDismiss }) => {
  const { categories, addCategory, renameCategory, deleteCategory, toast } = useHisab();
  const [input, setInput] = useState<NameInputState | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const sections: { kind: 'expense' | 'income'; label: string }[] = [
    { kind: 'expense', label: 'খরচের খাত' },
    { kind: 'income', label: 'আয়ের খাত' },
  ];

  return (
    <>
      <ModalShell onDismiss={onDismiss}>
        <div className="flex-1 overflow-y-auto max-h-[65vh] pr-1 space-y-3">
          {sections.map(({ kind, label }) => (
            <div key={kind}>
              <div className="flex items-center justify-between pt-1 pb-1.5">
                <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  {label}
                </span>
                <button
                  type="button"
                  onClick={() => setInput({ id: null, kind, text: '' })}
                  className="p-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400"
                  aria-label="নতুন খাত"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {categories
                  .filter((c) => c.kind === kind)
                  .map((c) => (
                    <div key={c.id} className="flex items-center justify-between py-1.5">
                      <span className="text-sm text-slate-800 dark:text-slate-100 flex-1 truncate">
                        {c.name}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setInput({ id: c.id, kind, text: c.name })}
                          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label="এডিট"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(c)}
                          className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                          aria-label="মুছুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end mt-4 pt-2 border-t border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={onDismiss}
            className="btn-3d px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500"
          >
            বন্ধ করুন
          </button>
        </div>
      </ModalShell>

      {input && (
        <FormDialog
          title={input.id == null ? 'নতুন খাত' : 'খাতের নাম বদল'}
          confirmText="সংরক্ষণ"
          onDismiss={() => setInput(null)}
          onConfirm={() => {
            const n = input.text.trim();
            if (!n) {
              toast('নাম দিন');
            } else if (
              categories.some((c) => c.kind === input.kind && c.name === n && c.id !== input.id)
            ) {
              toast('এই নামের খাত আগেই আছে');
            } else {
              if (input.id == null) addCategory(n, input.kind);
              else renameCategory(input.id, n);
              setInput(null);
            }
          }}
        >
          <TextInput
            value={input.text}
            onChange={(t) => setInput({ ...input, text: t })}
            label="খাতের নাম"
          />
        </FormDialog>
      )}

      {deleting && (
        <ConfirmDialog
          title={`"${deleting.name}" মুছবেন?`}
          text="আগের লেনদেন যেমন আছে তেমনই থাকবে; শুধু নতুন লেনদেনে এই খাত আর আসবে না।"
          onConfirm={() => {
            deleteCategory(deleting.id);
            setDeleting(null);
          }}
          onDismiss={() => setDeleting(null)}
        />
      )}
    </>
  );
};
