import { useState } from "react";
import { Modal } from "./Modal";
import { Button } from "./ui";

export function ConfirmButton({
  label,
  title,
  body,
  confirmLabel,
  onConfirm,
}: {
  label: string;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      setBusy(false);
      return;
    }
    setBusy(false);
  };
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        {label}
      </Button>
      {open && (
        <Modal title={title} onClose={() => setOpen(false)}>
          <p className="text-ink-soft">{body}</p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Volver
            </Button>
            <Button
              className="bg-[#c81e3a] text-white hover:opacity-85"
              disabled={busy}
              onClick={() => void confirm()}
            >
              {confirmLabel}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
