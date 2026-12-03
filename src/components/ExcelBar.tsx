import React, { useRef, useState } from 'react';
import { ArrowLeftRight, Settings } from 'lucide-react';
import { useHisab } from '../context/HisabContext';
import {
  base64ToArrayBuffer,
  BrowserBackupItem,
  exportXlsxDownload,
  listBrowserBackups,
} from '../utils/excelIO';
import { SettingsDialog } from './SettingsDialog';
import { ConfirmDialog, ModalShell } from './UiPrimitives';

export const ExcelBar: React.FC<{ onTransfer: () => void }> = ({ onTransfer }) => {
  const { exportSheets, importXlsxBuffer, toast } = useHisab();
  const [showSettings, setShowSettings] = useState(false);
  const [picking, setPicking] = useState(false);
  const [backups, setBackups] = useState<BrowserBackupItem[]>([]);
  const [pendingBuffer, setPendingBuffer] = useState<ArrayBuffer | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const doExport = () => {
    try {
      const filename = exportXlsxDownload(exportSheets());
      toast(`ব্যাকআপ ডাউনলোড হয়েছে (${filename})`);
    } catch {
      toast('এক্সপোর্ট করা গেল না');
    }
  };

  const openList = () => {
    setBackups(listBrowserBackups());
    setPicking(true);
  };

  return (
    <>
      <div className="flex items-center gap-2 px-3 py-1.5">
        <button
          type="button"
          onClick={doExport}
          className="flex-1 h-10 rounded-xl card-3d text-sm font-bold text-slate-800 dark:text-slate-100"
        >
          এক্সপোর্ট
        </button>
        <button
          type="button"
          onClick={onTransfer}
          aria-label="ট্রান্সফার"
          className="w-11 h-10 rounded-xl card-3d flex items-center justify-center text-emerald-700 dark:text-emerald-400"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={openList}
          className="flex-1 h-10 rounded-xl card-3d text-sm font-bold text-slate-800 dark:text-slate-100"
        >
          ইম্পোর্ট
        </button>
        <button
          type="button"
          onClick={() => setShowSettings(true)}
          aria-label="সেটিং"
          className="w-10 h-10 rounded-xl card-3d flex items-center justify-center text-slate-600 dark:text-slate-300"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) {
            const buf = await f.arrayBuffer();
            setPendingBuffer(buf);
          }
        }}
      />

      {showSettings && <SettingsDialog onDismiss={() => setShowSettings(false)} />}

      {picking && (
        <ModalShell onDismiss={() => setPicking(false)} maxWidthClass="max-w-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
            ব্যাকআপ বেছে নিন
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            সংরক্ষিত ব্রাউজার ব্যাকআপ
          </p>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-700">
            {backups.length === 0 ? (
              <p className="py-5 text-sm text-slate-500 dark:text-slate-400">
                কোনো ব্যাকআপ পাওয়া যায়নি
              </p>
            ) : (
              backups.map((b) => (
                <button
                  key={b.name}
                  type="button"
                  onClick={() => {
                    setPicking(false);
                    setPendingBuffer(base64ToArrayBuffer(b.base64));
                  }}
                  className="w-full text-left py-3 text-sm font-medium text-slate-800 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  {b.name}
                </button>
              ))
            )}
          </div>
          <div className="flex items-center justify-end gap-2 mt-4 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setPicking(false)}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={() => {
                setPicking(false);
                fileInputRef.current?.click();
              }}
              className="btn-3d px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500"
            >
              অন্য ফাইল বেছে নিন
            </button>
          </div>
        </ModalShell>
      )}

      {pendingBuffer && (
        <ConfirmDialog
          title="ইম্পোর্ট করবেন?"
          text="বর্তমান সব ডেটা (অ্যাকাউন্ট, লেনদেন, ধার-হিসাব, খাত) মুছে ফাইলের ডেটা বসবে। আগে এক্সপোর্ট করে রাখা ভালো।"
          confirmText="ইম্পোর্ট"
          destructive={false}
          onDismiss={() => setPendingBuffer(null)}
          onConfirm={() => {
            const buf = pendingBuffer;
            setPendingBuffer(null);
            const ok = importXlsxBuffer(buf);
            toast(ok ? 'ইম্পোর্ট হয়েছে' : 'ইম্পোর্ট হয়নি, ফাইলটি সঠিক নয়');
          }}
        />
      )}
    </>
  );
};
