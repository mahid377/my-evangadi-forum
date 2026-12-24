// የ PDF ገጾችን ወደ ተደራራቢ ቁርጥራጮች (chunks) ይከፍላል።
// እያንዳንዱ chunk የትኛው ገጽ ላይ እንደሆነ (page_start, page_end) ያውቃል።
export function chunkPages(pages, { size = 1000, overlap = 200 } = {}) {
  let full = "";
  const ranges = [];

  for (const page of pages) {
    // ብዙ ክፍተቶችንና መስመሮችን ወደ አንድ ክፍተት ይቀይራል
    const text = String(page.text || "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;

    if (full) full += " ";
    const start = full.length;
    full += text;
    ranges.push({ page: page.num, start, end: full.length });
  }

  if (!full) return [];

  // አንድ ቦታ (offset) የትኛው ገጽ ላይ እንዳለ ይነግራል
  const pageAt = (offset) => {
    for (const range of ranges) {
      if (offset <= range.end) return range.page;
    }
    return ranges[ranges.length - 1].page;
  };

  const chunks = [];
  let pos = 0;

  while (pos < full.length) {
    let end = Math.min(pos + size, full.length);

    // በዓረፍተ ነገር (ወይም በቃል) መጨረሻ ለመቁረጥ ይሞክራል
    if (end < full.length) {
      const slice = full.slice(pos, end);
      const sentenceEnd = Math.max(
        slice.lastIndexOf(". "),
        slice.lastIndexOf("? "),
        slice.lastIndexOf("! "),
      );

      if (sentenceEnd > size * 0.6) {
        end = pos + sentenceEnd + 1;
      } else {
        const space = slice.lastIndexOf(" ");
        if (space > size * 0.6) end = pos + space;
      }
    }

    const content = full.slice(pos, end).trim();
    if (content) {
      chunks.push({
        content,
        pageStart: pageAt(pos),
        pageEnd: pageAt(Math.max(end - 1, pos)),
      });
    }

    if (end >= full.length) break;
    pos = Math.max(end - overlap, pos + 1);
  }

  return chunks;
}
