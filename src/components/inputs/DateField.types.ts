export type DateFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  variant?: "field" | "row";
  label?: string;
};
