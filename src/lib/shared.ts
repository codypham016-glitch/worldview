/**
 * Computes something once and gives every visitor the same result for a short time. The news desk takes about half a
 * second to assemble, and nothing else can be answered while that runs, so it should not happen on every visit.
 */
export function shared<T>(seconds: number, make: () => Promise<T>): () => Promise<T> {
  let value: Promise<T> | undefined;
  let expires = 0;
  return () => {
    if (value && Date.now() < expires) return value;
    const next = make();
    value = next;
    expires = Date.now() + seconds * 1000;
    // A failure is not worth keeping: the next visitor tries again.
    next.catch(() => { if (value === next) value = undefined; });
    return next;
  };
}
