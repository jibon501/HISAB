import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useHisab } from '../context/HisabContext';
import { AppSettings, isBiometricSupported } from '../state/appSettings';
import { PinPromptDialog } from './LockScreen';
import { ModalShell } from './UiPrimitives';

type PinStep =
  | { kind: 'none' }
  | { kind: 'new' }
  | { kind: 'confirm'; first: string }
  | { kind: 'verifyDisable' }
  | { kind: 'verifyChange' };

export const SettingsDialog: React.FC<{ onDismiss: () => void }> = ({ onDismiss }) => {
  const { dark, hasPin, biometric, updateDark, refreshSettings } = useHisab();
  const [step, setStep] = useState<PinStep>({ kind: 'none' });
  const [wrongPin, setWrongPin] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    isBiometricSupported().then(setBioAvailable);
  }, []);

  return (
    <>
      <ModalShell onDismiss={onDismiss} maxWidthClass="max-w-sm">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-3">সেটিং</h2>
        <div className="space-y-3.5 text-sm">
          {/* থিম */}
          <div>
            <p className="font-bold text-slate-900 dark:text-slate-100 mb-2">থিম</p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => updateDark(false)}
                className={`flex-1 py-2 px-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
                  !dark
                    ? 'btn-3d bg-emerald-600 text-white'
                    : 'card-3d text-slate-700 dark:text-slate-200'
                }`}
              >
                <Sun className="w-4 h-4" />
                দিন
              </button>
              <button
                type="button"
                onClick={() => updateDark(true)}
                className={`flex-1 py-2 px-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
                  dark
                    ? 'btn-3d bg-emerald-600 text-white'
                    : 'card-3d text-slate-700 dark:text-slate-200'
                }`}
              >
                <Moon className="w-4 h-4" />
                রাত
              </button>
            </div>
          </div>

          <hr className="border-slate-200 dark:border-slate-700" />

          {/* পিন লক */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100">৪ সংখ্যার পিন লক</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">অ্যাপ খুলতে পিন লাগবে</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hasPin}
              onClick={() => {
                setWrongPin(false);
                setStep(hasPin ? { kind: 'verifyDisable' } : { kind: 'new' });
              }}
              className={`w-12 h-7 rounded-full p-1 transition-colors groove-3d flex items-center ${
                hasPin ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-md" />
            </button>
          </div>
          {hasPin && (
            <button
              type="button"
              onClick={() => {
                setWrongPin(false);
                setStep({ kind: 'verifyChange' });
              }}
              className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              পিন বদলান
            </button>
          )}

          <hr className="border-slate-200 dark:border-slate-700" />

          {/* বায়োমেট্রিক */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100">বায়োমেট্রিক লক</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {!hasPin
                  ? 'আগে পিন সেট করুন'
                  : !bioAvailable
                    ? 'এই ফোনে আঙুলের ছাপ/মুখ সেট করা নেই'
                    : 'আঙুলের ছাপ বা মুখ দিয়ে খুলুন'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              disabled={!hasPin || !bioAvailable}
              aria-checked={biometric}
              onClick={() => {
                AppSettings.updateBiometric(!biometric);
                refreshSettings();
              }}
              className={`w-12 h-7 rounded-full p-1 transition-colors groove-3d flex items-center disabled:opacity-45 ${
                biometric
                  ? 'bg-emerald-600 justify-end'
                  : 'bg-slate-300 dark:bg-slate-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-md" />
            </button>
          </div>

          <hr className="border-slate-200 dark:border-slate-700" />
          <p className="text-xs text-slate-500 dark:text-slate-400">ভার্সন ১.১</p>
        </div>

        <div className="flex justify-end mt-4">
          <button
            type="button"
            onClick={onDismiss}
            className="btn-3d px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500"
          >
            ঠিক আছে
          </button>
        </div>
      </ModalShell>

      {step.kind === 'new' && (
        <PinPromptDialog
          title="নতুন ৪ সংখ্যার পিন"
          error={wrongPin ? 'দুটি পিন মেলেনি, আবার লিখুন' : null}
          onCancel={() => setStep({ kind: 'none' })}
          onComplete={(pin) => {
            setWrongPin(false);
            setStep({ kind: 'confirm', first: pin });
          }}
        />
      )}

      {step.kind === 'confirm' && (
        <PinPromptDialog
          title="পিনটি আবার লিখুন"
          error={null}
          onCancel={() => setStep({ kind: 'none' })}
          onComplete={async (again) => {
            if (again === step.first) {
              await AppSettings.setPin(again);
              refreshSettings();
              setWrongPin(false);
              setStep({ kind: 'none' });
            } else {
              setWrongPin(true);
              setStep({ kind: 'new' });
            }
          }}
        />
      )}

      {step.kind === 'verifyDisable' && (
        <PinPromptDialog
          title="বর্তমান পিন দিন"
          error={wrongPin ? 'ভুল পিন' : null}
          onCancel={() => setStep({ kind: 'none' })}
          onComplete={async (pin) => {
            if (await AppSettings.checkPin(pin)) {
              AppSettings.clearPin();
              refreshSettings();
              setWrongPin(false);
              setStep({ kind: 'none' });
            } else {
              setWrongPin(true);
            }
          }}
        />
      )}

      {step.kind === 'verifyChange' && (
        <PinPromptDialog
          title="বর্তমান পিন দিন"
          error={wrongPin ? 'ভুল পিন' : null}
          onCancel={() => setStep({ kind: 'none' })}
          onComplete={async (pin) => {
            if (await AppSettings.checkPin(pin)) {
              setWrongPin(false);
              setStep({ kind: 'new' });
            } else {
              setWrongPin(true);
            }
          }}
        />
      )}
    </>
  );
};
