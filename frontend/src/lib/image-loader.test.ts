import { describe, expect, it } from "vitest";

import imageLoader from "./image-loader";

describe("imageLoader", () => {
  it("pide a Cloudinary la foto al ancho justo y en el mejor formato", () => {
    const src = "https://res.cloudinary.com/demo/image/upload/v1/nahluu/products/abc.webp";

    expect(imageLoader({ src, width: 640 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_640,c_limit/v1/nahluu/products/abc.webp",
    );
  });

  it("respeta la calidad si se indica", () => {
    const src = "https://res.cloudinary.com/demo/image/upload/v1/abc.webp";

    expect(imageLoader({ src, width: 320, quality: 80 })).toContain("f_auto,q_80,w_320,c_limit");
  });

  it("deja igual las fotos que no son de Cloudinary", () => {
    const src = "http://localhost:8000/media/products/abc.webp";

    expect(imageLoader({ src, width: 640 })).toBe(src);
  });
});
