"use client";

import { useState, useTransition } from "react";
import { remove } from "./actions";

export function RemoveForm({ slug }: { slug: string }) {
  const [done, setDone] = useState<boolean | null>(null);
  const [pending, start] = useTransition();
  if (done) {
    return (
      <p role="status" className="mt-6 font-semibold text-success">
        Removed. The preview is offline now. Sorry to have bothered you.
      </p>
    );
  }
  return (
    <div className="mt-6 flex flex-col gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setDone(await remove(slug)))}
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-navy px-6 font-bold text-white hover:bg-[#13285a] disabled:opacity-60"
      >
        {pending ? "Removing…" : "Remove preview"}
      </button>
      {done === false && <p role="alert" className="text-sm font-semibold text-danger">That didn&apos;t work. Reload the page and try again.</p>}
    </div>
  );
}
