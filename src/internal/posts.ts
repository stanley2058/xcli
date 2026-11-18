import { getObject } from "./util.ts";

export function getFullPostText(post: Record<string, unknown>): string | undefined {
  const article = getObject(post["article"]);
  for (const articleText of [article?.["plain_text"], article?.["plainText"]]) {
    if (typeof articleText === "string" && articleText.trim().length > 0) return articleText;
  }

  const noteTweet = getObject(post["note_tweet"]) ?? getObject(post["noteTweet"]);
  const noteText = noteTweet?.["text"];
  if (typeof noteText === "string") return noteText;

  return typeof post["text"] === "string" ? post["text"] : undefined;
}

function normalizePostText(post: Record<string, unknown>): Record<string, unknown> {
  const fullText = getFullPostText(post);
  if (fullText === undefined || post["text"] === fullText) return post;
  return { ...post, text: fullText };
}

export function normalizePostResponseText(response: unknown): unknown {
  const obj = getObject(response);
  if (!obj) return response;

  const data = obj["data"];
  if (Array.isArray(data)) {
    return {
      ...obj,
      data: data.map((item) => {
        const post = getObject(item);
        return post ? normalizePostText(post) : item;
      }),
    };
  }

  const post = getObject(data);
  if (!post) return response;
  return { ...obj, data: normalizePostText(post) };
}