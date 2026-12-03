import React, { useEffect, useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';
import { AppSettings, isBiometricSupported } from '../state/appSettings';
import { ConfirmDialog, ModalShell } from './UiPrimitives';

const MASTER_PASSWORD = '1234';

type ForgotStep = 'none' | 'master' | 'newPin' | 'confirm';

export const PinPromptDialog: React.FC<{
  title: string;
  error: string | null;
  onCancel: () => void;
  onComplete: (pin: string) => void;
}> = ({ title, error, onCancel, onComplete }) => {
  const [value, setValue] = useState('');

  useEffect(() => {
    setValue('');
  }, [title, error]);

  return (
    <ModalShell onDismiss={onCancel} maxWidthClass="max-w-xs">
      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-3">{title}</h3>
      <input
        type="password"
        inputMode="numeric"
        maxLength={4}
        autoFocus
        value={value}
        onChange={(e) => {
          const s = e.target.value;
          if (/^[0-9]*$/.test(s) && s.length <= 4) {
            setValue(s);
            if (s.length === 4) {
              onComplete(s);
            }
          }
        }}
        className={`w-full h-12 px-4 rounded-xl text-center text-xl tracking-[0.5em] bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 outline-none groove-3d ${
          error ? 'border-2 border-red-500' : 'border border-slate-300 dark:border-slate-600'
        }`}
      />
      {error && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex justify-end mt-4">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-1.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          বাতিল
        </button>
      </div>
    </ModalShell>
  );
};

export const LockScreen: React.FC<{
  biometricEnabled: boolean;
  onUnlock: () => void;
}> = ({ biometricEnabled, onUnlock }) => {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);
  const [forgot, setForgot] = useState<ForgotStep>('none');
  const [masterInput, setMasterInput] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [bioReady, setBioReady] = useState(false);

  useEffect(() => {
    let active = true;
    isBiometricSupported().then((ok) => {
      if (active) setBioReady(biometricEnabled && ok);
    });
    return () => {
      active = false;
    };
  }, [biometricEnabled]);

  const askBiometric = async () => {
    try {
      if (!navigator.credentials || !window.PublicKeyCredential) return;
      // Attempt platform user verification if registered, otherwise keep PIN pad ready
      const challenge = new Uint8Array(16);
      crypto.getRandomValues(challenge);
      await navigator.credentials.get({
        publicKey: {
          challenge,
          userVerification: 'required',
          timeout: 30000,
        },
      });
      onUnlock();
    } catch {
      // Fall back to PIN pad quietly
    }
  };

  const press = async (d: string) => {
    if (entered.length >= 4) return;
    setError(false);
    const next = entered + d;
    setEntered(next);
    if (next.length === 4) {
      const ok = await AppSettings.checkPin(next);
      if (ok) {
        onUnlock();
      } else {
        setError(true);
        setEntered('');
      }
    }
  };

  const rows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <div className="min-h-screen ui-3d-canvas flex flex-col items-center justify-center p-6 select-none">
      <div className="modal-3d rounded-3xl px-8 py-9 w-full max-w-sm flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center fab-3d mb-3">
          <Lock className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">হিসাব</h1>
        <p
          className={`text-sm mt-1 ${
            error ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {error ? 'ভুল পিন, আবার চেষ্টা করুন' : 'পিন দিন'}
        </p>

        {/* ৪টি বিন্দু */}
        <div className="flex items-center gap-4 my-6">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                i < entered.length
                  ? 'bg-emerald-600 scale-110 shadow-[0_2px_6px_rgba(5,150,105,0.5)]'
                  : 'bg-slate-300 dark:bg-slate-700 groove-3d'
              }`}
            />
          ))}
        </div>

        {/* ৩ডি পিন প্যাড */}
        <div className="space-y-3">
          {rows.map((r, ri) => (
            <div key={ri} className="flex items-center justify-center gap-5">
              {r.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => press(d)}
                  className="w-16 h-16 rounded-full card-3d flex items-center justify-center text-2xl font-semibold text-slate-800 dark:text-slate-100 tabular-nums"
                >
                  {d}
                </button>
              ))}
            </div>
          ))}
          <div className="flex items-center justify-center gap-5">
            {bioReady ? (
              <button
                type="button"
                onClick={askBiometric}
                aria-label="বায়োমেট্রিক"
                className="w-16 h-16 rounded-full card-3d flex items-center justify-center text-emerald-700 dark:text-emerald-400"
              >
                <Fingerprint className="w-7 h-7" />
              </button>
            ) : (
              <div className="w-16 h-16" />
            )}
            <button
              type="button"
              onClick={() => press('0')}
              className="w-16 h-16 rounded-full card-3d flex items-center justify-center text-2xl font-semibold text-slate-800 dark:text-slate-100 tabular-nums"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setEntered((prev) => prev.slice(0, -1))}
              aria-label="মুছুন"
              className="w-16 h-16 rounded-full card-3d flex items-center justify-center text-slate-600 dark:text-slate-300"
            >
              <Delete className="w-6 h-6" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setResetError(null);
            setMasterInput('');
            setForgot('master');
          }}
          className="mt-5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400"
        >
          পিন ভুলে গেছেন
        </button>
      </div>

      {forgot === 'master' && (
        <ModalShell onDismiss={() => setForgot('none')} maxWidthClass="max-w-xs">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-3">পিন রিসেট</h3>
          <input
            type="password"
            placeholder="মাস্টার পাসওয়ার্ড"
            autoFocus
            value={masterInput}
            onChange={(e) => setMasterInput(e.target.value)}
            className={`w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 outline-none groove-3d ${
              resetError ? 'border-2 border-red-500' : 'border border-slate-300 dark:border-slate-600'
            }`}
          />
          {resetError && <p className="mt-1.5 text-xs text-red-600">{resetError}</p>}
          <div className="flex justify-end gap-2 mt-4">
            <button
              type="button"
              onClick={() => setForgot('none')}
              className="px-3.5 py-1.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={() => {
                if (masterInput === MASTER_PASSWORD) {
                  setResetError(null);
                  setForgot('newPin');
                } else {
                  setResetError('ভুল মাস্টার পাসওয়ার্ড');
                }
              }}
              className="btn-3d px-4 py-1.5 rounded-xl text-sm font-bold text-white bg-emerald-600"
            >
              ঠিক আছে
            </button>
          </div>
        </ModalShell>
      )}

      {forgot === 'newPin' && (
        <PinPromptDialog
          title="নতুন ৪ সংখ্যার পিন"
          error={resetError}
          onCancel={() => setForgot('none')}
          onComplete={(pin) => {
            setResetError(null);
            setFirstPin(pin);
            setForgot('confirm');
          }}
        />
      )}

      {forgot === 'confirm' && (
        <PinPromptDialog
          title="পিনটি আবার লিখুন"
          error={null}
          onCancel={() => setForgot('none')}
          onComplete={async (again) => {
            if (again === firstPin) {
              await AppSettings.setPin(again);
              setForgot('none');
              onUnlock();
            } else {
              setResetError('দুটি পিন মেলেনি, আবার লিখুন');
              setForgot('newPin');
            }
          }}
        />
      )}
    </div>
  );
};
