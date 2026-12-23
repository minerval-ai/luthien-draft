"use client";
export default function Error({ reset }: { reset: () => void }) {
  return <div className="page"><h1>This page could not be loaded</h1><p className="lede">We could not reach Minerval, where the claims are kept.</p><button onClick={reset}>Try again</button></div>;
}
