export type DateFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  variant?: "field" | "row";
  label?: string;
};
