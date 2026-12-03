import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const TOAST_DURATION = 4200;

const ToastMessageContext = createContext("");
const NotifyContext = createContext<(message: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const notify = useCallback((next: string) => setMessage(next), []);
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(""), TOAST_DURATION);
    return () => clearTimeout(timeout);
  }, [message]);
  return (
    <NotifyContext.Provider value={notify}>
      <ToastMessageContext.Provider value={message}>
        {children}
      </ToastMessageContext.Provider>
    </NotifyContext.Provider>
  );
}

export const useNotify = () => useContext(NotifyContext);

export const useToastMessage = () => useContext(ToastMessageContext);
