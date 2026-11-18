import { describe, expect, test } from "bun:test";

import { getFullPostText, normalizePostResponseText } from "../src/internal/posts.ts";

describe("getFullPostText", () => {
  test.each(["plainText", "plain_text"])("prefers article %s over note and post text", (field) => {
    expect(getFullPostText({
      text: "article link",
      noteTweet: { text: "note text" },
      article: { title: "Title", [field]: "Full article\n\nSecond paragraph" },
    })).toBe("Full article\n\nSecond paragraph");
  });

  test.each([undefined, "", "   ", 42])("falls back when article body is unavailable: %s", (body) => {
    expect(getFullPostText({
      text: "article link",
      noteTweet: { text: "note text" },
      article: { title: "Title", plainText: body },
    })).toBe("note text");
  });

  test.each(["", "   ", 42])("uses camel-cased article body when snake-cased body is invalid: %s", (body) => {
    expect(getFullPostText({
      text: "article link",
      noteTweet: { text: "note text" },
      article: { plain_text: body, plainText: "Full article" },
    })).toBe("Full article");
  });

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
  test("normalizes articles and ordinary posts together while preserving article metadata", () => {
    const article = { title: "Title", plainText: "Full article\n\nSecond paragraph" };
    const response = { data: [
      { id: "1", text: "article link", article },
      { id: "2", text: "ordinary post" },
    ] };
    expect(normalizePostResponseText(response)).toEqual({ data: [
      { id: "1", text: article.plainText, article },
      { id: "2", text: "ordinary post" },
    ] });
    expect(response.data[0]?.text).toBe("article link");
  });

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