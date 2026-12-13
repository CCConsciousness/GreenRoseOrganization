/* Opt-in navigation for owned Green Rose applications. */
export function mountNavigation(container, registry, currentId = "") {
  if (!(container instanceof Element)) throw new TypeError("Navigation container required");
  const safeUrl = value => {
    try { const url = new URL(value); return url.protocol === "https:" ? url.href : null; } catch { return null; }
  };
  const nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Green Rose ecosystem");
  const list = document.createElement("ul");
  const entries = [{id:"headquarters",name:"Green Rose Headquarters",url:registry.headquarters}, ...registry.applications];
  for (const entry of entries) {
    const url = safeUrl(entry.url);
    if (!url) continue;
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = url;
    link.textContent = entry.name;
    if (entry.id === currentId) link.setAttribute("aria-current","page");
    li.append(link);
    list.append(li);
  }
  nav.append(list);
  container.replaceChildren(nav);
  return nav;
}
