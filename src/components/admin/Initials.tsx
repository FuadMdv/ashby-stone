/** A person without a photograph: two letters on a tinted circle. */
export function Initials({ name }: { name: string }) {
  const letters = name.split(" ").map((word) => word[0]).slice(0, 2).join("");
  return <i className="initials" aria-hidden="true">{letters}</i>;
}
