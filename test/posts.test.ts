import { describe, expect, test } from "bun:test";

import { getFullPostText, normalizePostResponseText } from "../src/internal/posts.ts";

describe("getFullPostText", () => {
  test("prefers camel-cased note text", () => {
    expect(getFullPostText({ text: "preview", noteTweet: { text: "full text" } })).toBe("full text");
  });

  test("prefers snake-cased note text", () => {
    expect(getFullPostText({ text: "preview", note_tweet: { text: "full text" } })).toBe("full text");
  });

  test("falls back to text", () => {
    expect(getFullPostText({ text: "ordinary text" })).toBe("ordinary text");
  });
});

describe("normalizePostResponseText", () => {
  test("replaces text in array responses without mutating the input", () => {
    const response = {
      data: [{ id: "1", text: "preview", noteTweet: { text: "full text" } }],
      meta: { resultCount: 1 },
    };

    expect(normalizePostResponseText(response)).toEqual({
      data: [{ id: "1", text: "full text", noteTweet: { text: "full text" } }],
      meta: { resultCount: 1 },
    });
    expect(response.data[0]?.text).toBe("preview");
  });

  test("replaces text in object responses", () => {
    expect(
      normalizePostResponseText({
        data: { id: "1", text: "preview", note_tweet: { text: "full text" } },
      })
    ).toEqual({
      data: { id: "1", text: "full text", note_tweet: { text: "full text" } },
    });
  });
});