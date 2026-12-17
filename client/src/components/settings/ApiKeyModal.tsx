import { ScanText } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { ApiKeyForm } from './ApiKeyForm';

interface ApiKeyModalProps {
  open: boolean;
  onClose: () => void;
  /** The server has its own key, so adding one is optional. */
  optional: boolean;
}

/** Shown when the app opens without a saved key. */
export function ApiKeyModal({ open, onClose, optional }: ApiKeyModalProps) {
  return (
    <Modal open={open} onClose={onClose} className="max-w-md max-h-[92dvh] overflow-y-auto">
      <div className="p-6">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
            <ScanText className="size-6" />
          </div>
          <h2 className="mt-4 text-xl font-semibold tracking-tight">Add your Gemini API key</h2>
          <p className="mt-1.5 text-sm text-zinc-500">
            Lumen uses Google Gemini to read pages and answer questions. Use your own free key: it only takes a minute.
          </p>
        </div>
        <ApiKeyForm onSaved={onClose} />
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full cursor-pointer py-2 text-center text-[13px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          {optional ? 'Skip — use the shared key on this server' : 'Not now'}
        </button>
      </div>
    </Modal>
  );
}
