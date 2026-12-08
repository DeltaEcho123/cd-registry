export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function artistSortKey(
  displayName: string,
  artistType: "person" | "group"
): string {
  const cleaned = displayName.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";

  if (artistType === "group") {
    const withoutArticle = cleaned.replace(/^(the|a|an)\s+/i, "");
    return normalize(withoutArticle.split(" ")[0]);
  }

  const words = cleaned.split(" ");
  return normalize(words[words.length - 1]);
}

export function albumSortTitle(title: string): string {
  return title.replace(/\s+/g, " ").trim();
}
