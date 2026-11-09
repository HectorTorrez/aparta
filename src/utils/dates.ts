export const dateLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
  });
export const formatLocalDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const today = () => formatLocalDate(new Date());
