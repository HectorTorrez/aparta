export const dateLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
  });
export const today = () => new Date().toISOString().slice(0, 10);
