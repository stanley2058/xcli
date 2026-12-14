import { describe, expect, test } from "bun:test";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { collectPostMedia, downloadPostMediaAssets } from "../src/internal/media.ts";

describe("collectPostMedia", () => {
  test("picks the highest-bitrate MP4 per video and keeps photo URLs", () => {
    const { downloadable, summaries } = collectPostMedia({
      data: [{ id: "1", attachments: { mediaKeys: ["a", "b", "c"] } }],
      includes: {
        media: [
          {
            mediaKey: "a",
            type: "video",
            previewImageUrl: "preview.jpg",
            variants: [
              { contentType: "video/mp4", url: "unknown.mp4" },
              { contentType: "video/mp4", bitRate: 256000, url: "low.mp4" },
              { contentType: "video/mp4", bitRate: 25128000, url: "best.mp4?tag=1" },
              { contentType: "video/mp4", bitRate: 10368000, url: "medium.mp4" },
              { contentType: "video/mp4", bitRate: 30000000, url: " " },
              { contentType: "application/x-mpegURL", bitRate: 40000000, url: "playlist.m3u8" },
            ],
          },
          { mediaKey: "b", type: "photo", url: "photo.jpg", previewImageUrl: "thumb.jpg" },
          {
            mediaKey: "c",
            type: "video",
            variants: [{ contentType: "video/mp4", bitRate: 128000, url: "second.mp4" }],
          },
        ],
      },
    });

    expect(downloadable.map((asset) => asset.url)).toEqual(["best.mp4?tag=1", "photo.jpg", "second.mp4"]);
    expect(summaries.get("1")?.downloadable).toBe(3);
  });

  test("handles snake_case variants and falls back to previews when only HLS is available", () => {
    const { downloadable } = collectPostMedia({
      data: { id: "1", attachments: { media_keys: ["a", "b"] } },
      includes: {
        media: [
          {
            media_key: "a",
            type: "video",
            variants: [
              { content_type: "video/mp4", bit_rate: 256000, url: "low.mp4" },
              { content_type: "video/mp4", bit_rate: 832000, url: "high.mp4" },
            ],
          },
          {
            media_key: "b",
            type: "video",
            preview_image_url: "thumb.jpg",
            variants: [{ content_type: "application/x-mpegURL", url: "playlist.m3u8" }],
          },
        ],
      },
    });

    expect(downloadable.map((asset) => asset.url)).toEqual(["high.mp4", "thumb.jpg"]);
  });
});

test("saves an animated GIF's MP4 without a bitrate alongside a photo", async () => {
  const { downloadable } = collectPostMedia({
    data: { id: "1", attachments: { mediaKeys: ["a", "b"] } },
    includes: {
      media: [
        {
          mediaKey: "a",
          type: "animated_gif",
          variants: [{ contentType: "video/mp4", url: "data:video/mp4,animation" }],
        },
        { mediaKey: "b", type: "photo", url: "data:image/jpeg,photo" },
      ],
    },
  });

  const dir = await mkdtemp(join(tmpdir(), "xcli-media-"));
  try {
    const report = await downloadPostMediaAssets(downloadable, dir);
    expect(report.errors).toEqual([]);
    expect((await readdir(dir)).sort()).toEqual(["1_a_variant.mp4", "1_b_url.jpg"]);
    expect(await readFile(join(dir, "1_a_variant.mp4"), "utf8")).toBe("animation");
    expect(await readFile(join(dir, "1_b_url.jpg"), "utf8")).toBe("photo");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
