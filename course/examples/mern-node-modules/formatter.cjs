let calls = 0;
module.exports = {
  label(title) {
    const clean = title.trim();
    if (!clean) throw Error("empty title");
    calls++;
    return clean.toUpperCase();
  },
  count() { return calls; }
};
