import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const TOAST_DURATION = 4200;

export type ToastTone = "success" | "error";

export type ToastState = {
  id: number;
  message: string;
  tone: ToastTone;
} | null;

const ToastMessageContext = createContext<ToastState>(null);
const NotifyContext = createContext<(message: string, tone?: ToastTone) => void>(
  () => {},
);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState>(null);
  const nextIdRef = useRef(0);
  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    if (!message) return;
    nextIdRef.current += 1;
    setToast({ id: nextIdRef.current, message, tone });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), TOAST_DURATION);
    return () => clearTimeout(timeout);
  }, [toast]);
  return (
    <NotifyContext.Provider value={notify}>
      <ToastMessageContext.Provider value={toast}>
        {children}
      </ToastMessageContext.Provider>
    </NotifyContext.Provider>
  );
}

export const useNotify = () => useContext(NotifyContext);

export const useToastMessage = () => useContext(ToastMessageContext);
