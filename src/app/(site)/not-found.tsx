import Link from "next/link";

export default function NotFound() {
  return (
    <div className="not-found">
      <h1>This slab is gone, or it was never here</h1>
      <Link className="btn btn-primary btn-large" href="/find">See what is in the yard</Link>
    </div>
  );
}
