// Inventory search. Understands how people write equipment details, so
// "8g ram", "8GB RAM" and "ram 8 gb" all find the same items.
import type { PublicEmployee } from "@/lib/assigned-employee";
import type { InventoryRow } from "@/lib/db-types";

/** Words that name a kind of memory or storage, and what they may match. */
const KINDS: Record<string, string[]> = {
  ram: ["ram", "memory"],
  memory: ["ram", "memory"],
  ssd: ["ssd", "nvme"],
  nvme: ["nvme"],
  hdd: ["hdd"],
  storage: ["storage", "ssd", "nvme", "hdd"],
};
const KIND = Object.keys(KINDS).join("|");
const SIZE = /^\d+(\.\d+)?[gt]b$/;
/** Sizes people write without a unit, as in "8 ram" or "512ssd". */
const BARE_SIZE = "2|3|4|6|8|12|16|18|24|32|36|48|64|96|120|128|240|250|256|480|500|512";

const FILLER = new Set(
  "a all an and any are find for give has have having in is item items list me of on please search show that the to which with".split(" ")
);

/** Keeps words from different fields from being read as one phrase. */
const BREAK = "|";

type Term = { word: string } | { size: string; kinds: string[] };

function toWords(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\bwi-fi\b/g, "wifi")
    .replace(/\b(?:core\s*-?\s*)?i\s*-?\s*([3579])\b/g, "i$1")
    .replace(/\bryzen\s*([3579])\b/g, "ryzen$1")
    .replace(/(\d)\s*(?:"|-?\s*inch(?:es)?\b)/g, "$1inch ")
    .replace(/(\d)\s*(gb|tb|mb|ghz|mhz|hz|gbps|mbps)(?![a-z]*[a-z]{4})/g, "$1$2 ")
    .replace(new RegExp(`(\\d)\\s*([gt])\\s*(?=(?:${KIND}|ddr\\d?)\\b)`, "g"), "$1$2b ")
    .replace(new RegExp(`\\b(${BARE_SIZE})\\s*(?=(?:${KIND})\\b)`, "g"), "$1gb ")
    .replace(/\b(?:1000|1024)gb\b/g, "1tb")
    .replace(new RegExp(`\\b(${KIND})\\s*:\\s*(\\d+(?:\\.\\d+)?[gt]b)\\b`, "g"), "$2 $1")
    .replace(/[,;\n]/g, ` ${BREAK} `)
    .split(/[^\p{L}\p{N}.|]+/u)
    .map((word) => word.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
}

/** Groups of terms: an item must match at least one term of every group. */
function parseQuery(query: string): Term[][] {
  const all = toWords(query).filter((word) => word !== BREAK);
  const useful = all.filter((word) => !FILLER.has(word));
  const words = useful.some((word) => word !== "or") ? useful : all;

  const groups: Term[][] = [];
  let joinNext = false;
  for (let i = 0; i < words.length; i++) {
    const [word, next, third, fourth] = words.slice(i, i + 4);
    if (word === "or" && words.length > 1) {
      joinNext = groups.length > 0;
      continue;
    }

    let term: Term = { word };
    if (SIZE.test(word) && KINDS[next]) {
      term = { size: word, kinds: KINDS[next] };
      i++;
    } else if (
      KINDS[word] &&
      SIZE.test(next ?? "") &&
      // In "ssd 8gb ram", the size belongs to "ram".
      (!KINDS[third] || SIZE.test(fourth ?? ""))
    ) {
      term = { size: next, kinds: KINDS[word] };
      i++;
    }

    if (joinNext) groups[groups.length - 1].push(term);
    else groups.push([term]);
    joinNext = false;
  }
  return groups;
}

function wordMatches(word: string, wanted: string) {
  // "8" must not find "80", and "8gb" must not find "128gb".
  if (/^\d+$/.test(wanted)) {
    return word.startsWith(wanted) && !/\d/.test(word[wanted.length] ?? "");
  }
  if (/\d/.test(wanted) || wanted.length < 4) return word.startsWith(wanted);
  // Also find singular from plural: "laptops" finds "laptop".
  return word.includes(wanted.replace(/s$/, ""));
}

function termMatches(term: Term, words: string[], sku: string) {
  if ("word" in term) {
    return (
      words.some((word) => wordMatches(word, term.word)) ||
      (/^\d{3,}$/.test(term.word) && sku.includes(term.word))
    );
  }

  // The kind must follow its size, as in "16gb ddr5 ram".
  return words.some((word, index) => {
    if (word !== term.size) return false;
    for (const after of words.slice(index + 1, index + 4)) {
      if (after === BREAK || SIZE.test(after)) return false;
      if (term.kinds.includes(after)) return true;
    }
    return false;
  });
}

/** Returns a test for whether an item matches everything in the search box. */
export function inventoryMatcher(query: string) {
  const groups = parseQuery(query);

  return (
    item: InventoryRow,
    categoryName = "",
    departmentName = "",
    employee?: PublicEmployee,
    signoffWords: string[] = []
  ) => {
    const words = toWords(
      [
        item.name,
        item.sku,
        item.description,
        item.note,
        item.status,
        item.condition,
        categoryName,
        departmentName,
        item.specs?.type,
        // "Headphones: No" must not be found by searching for headphones.
        ...(item.specs?.details ?? [])
          .filter(({ value }) => !/^(no|none)$/i.test(value.trim()))
          .map(({ label, value }) => `${value} ${label}`),
        employee?.employeeId,
        employee?.employeeName,
        employee?.officialEmail,
        ...signoffWords,
      ]
        .filter(Boolean)
        .join("\n")
    );
    return groups.every((group) => group.some((term) => termMatches(term, words, item.sku)));
  };
}
