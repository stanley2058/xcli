import { describe, expect, test } from "bun:test";

import { formatPostText } from "../src/internal/human.ts";

describe("formatPostText", () => {
  test("prefers camel-cased long-form post text", () => {
    expect(
      formatPostText({
        text: "short preview",
        noteTweet: { text: "the complete long-form post" },
      })
    ).toBe("the complete long-form post");
  });

  test("prefers snake-cased long-form post text", () => {
    expect(
      formatPostText({
        text: "short preview",
        note_tweet: { text: "the complete long-form post" },
      })
    ).toBe("the complete long-form post");
  });

  test("falls back to ordinary post text", () => {
    expect(formatPostText({ text: "ordinary post" })).toBe("ordinary post");
  });

  test("falls back when the long-form object has no text", () => {
    expect(formatPostText({ text: "ordinary post", noteTweet: {} })).toBe("ordinary post");
  });

  test("uses long-form entities for URL placeholders", () => {
    expect(
      formatPostText({
        text: "short preview",
        noteTweet: {
          text: "complete post https://t.co/media",
          entities: {
            urls: [
              {
                url: "https://t.co/media",
                expandedUrl: "https://x.com/example/status/1/photo/1",
              },
            ],
          },
        },
      })
    ).toBe("complete post [img1]");
  });
});
