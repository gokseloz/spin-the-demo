const DEMO_PARAM = "demo";

/** True when the URL has `?demo`, e.g. a link shared outside the team. */
export function isDemoUrl(): boolean {
  return new URLSearchParams(window.location.search).has(DEMO_PARAM);
}

/** Adds or removes `?demo` without reloading, so a refresh keeps the mode. */
export function setDemoUrl(on: boolean) {
  const url = new URL(window.location.href);
  if (on) url.searchParams.set(DEMO_PARAM, "");
  else url.searchParams.delete(DEMO_PARAM);
  // `?demo=` reads worse than `?demo`
  const href = url.toString().replace(`${DEMO_PARAM}=`, DEMO_PARAM);
  window.history.replaceState(null, "", href);
}
