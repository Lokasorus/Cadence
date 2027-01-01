function pageSize(value) {
  if (!value || !/^\d+$/.test(value)) return 10;
  const size = Number(value);
  return size >= 1 && size <= 100 ? size : 10;
}
const raw = import.meta.env.VITE_PAGE_SIZE;
if (pageSize(undefined) !== 10 || pageSize("0") !== 10 ||
    pageSize("3x") !== 10 || pageSize("100") !== 100)
  throw Error("invalid fallback");
document.querySelector("#report").textContent = [
  import.meta.env.MODE, typeof raw, pageSize(raw) + 1,
  typeof import.meta.env.SERVER_DEMO_MARKER
].join(" ");
