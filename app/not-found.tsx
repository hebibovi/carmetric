import Link from "next/link";
import { CALCULATORS } from "@/lib/constants/calculators";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-16 sm:px-6">
      <h1 className="font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-tight font-semibold">
        That page doesn’t exist
      </h1>
      <p className="mt-3 max-w-[60ch] text-[1.1rem] text-muted">
        The link may be old or mistyped. Pick a calculator below or go back to the home page.
      </p>
      <ul className="mt-8 flex flex-col gap-2">
        {CALCULATORS.map((c) => (
          <li key={c.id}>
            <Link href={c.href} className="text-accent-text underline underline-offset-4">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8">
        <Link href="/" className="font-medium text-ink underline underline-offset-4">
          Go to the home page
        </Link>
      </p>
    </div>
  );
}
