import { STOPWORDS } from "./constants";

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/\b[a-zA-Z+#\-]+\b/g) || []).filter(
    (w) => w.length > 1 && !STOPWORDS.has(w)
  );
}

export function buildNgrams(tokens: string[], maxN = 2): string[] {
  const ngrams: string[] = [...tokens];
  for (let n = 2; n <= maxN; n++) {
    for (let i = 0; i <= tokens.length - n; i++) {
      ngrams.push(tokens.slice(i, i + n).join(" "));
    }
  }
  return ngrams;
}

export function computeCosineSimilarity(vec1: number[], vec2: number[]): number {
  let dot = 0;
  let norm1 = 0;
  let norm2 = 0;
  const len = Math.max(vec1.length, vec2.length);
  for (let i = 0; i < len; i++) {
    const a = vec1[i] ?? 0;
    const b = vec2[i] ?? 0;
    dot += a * b;
    norm1 += a * a;
    norm2 += b * b;
  }
  if (norm1 === 0 || norm2 === 0) return 0;
  return dot / (Math.sqrt(norm1) * Math.sqrt(norm2));
}

/** TF-IDF vectors aligned to a shared vocabulary across all documents. */
export function buildTfidfMatrix(docs: string[]): { vocabulary: string[]; vectors: number[][] } {
  const docTokens = docs.map((doc) => buildNgrams(tokenize(doc)));
  const df = new Map<string, number>();

  for (const tokens of docTokens) {
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const vocabulary = [...df.keys()].filter((t) => t.length > 2).sort();
  const n = docs.length;
  const vectors: number[][] = [];

  for (const tokens of docTokens) {
    const tf = new Map<string, number>();
    for (const term of tokens) {
      tf.set(term, (tf.get(term) ?? 0) + 1);
    }
    const maxTf = Math.max(...tf.values(), 1);
    const vec = vocabulary.map((term) => {
      const termTf = (tf.get(term) ?? 0) / maxTf;
      const termDf = df.get(term) ?? 0;
      const idf = Math.log((1 + n) / (1 + termDf)) + 1;
      return termTf * idf;
    });
    vectors.push(vec);
  }

  return { vocabulary, vectors };
}

/** Rank unigrams/bigrams by TF-IDF weight in a single document. */
export function extractTopTerms(text: string, limit = 20): string[] {
  const { vocabulary, vectors } = buildTfidfMatrix([text]);
  const scores = vectors[0] ?? [];
  return vocabulary
    .map((term, i) => ({ term, score: scores[i] ?? 0 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.term);
}
