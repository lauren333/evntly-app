const normalize = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");

export function eventMatchesKeyword(event, query) {
  const terms = normalize(query).trim().split(" ").filter(Boolean);
  if (terms.length === 0) return true;

  const haystack = normalize(
    [
      event.title,
      event.venue?.name,
      event.venue?.city,
      event.venue?.street_address,
      event.location_name,
      event.time,
      event.description,
      ...(event.categories || []),
    ].join(" ")
  );

  return terms.every((t) => haystack.includes(t));
}