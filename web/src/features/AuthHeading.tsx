export function AuthHeading({ title, body }: { title: string; body?: string }) {
  return (
    <div className="mb-7">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {body && <p className="mt-2 text-muted-foreground">{body}</p>}
    </div>
  );
}
