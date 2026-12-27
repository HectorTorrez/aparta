import assert from "node:assert/strict";
import test from "node:test";
import { thumbnailUrl } from "../src/utils/images.ts";

const PHOTO = `https://api.aparta.app/uploads/${"a".repeat(32)}.jpg`;

test("las fotos subidas se piden en miniatura", () => {
  assert.equal(thumbnailUrl(PHOTO, 160), `${PHOTO}?w=160`);
});

test("las demás imágenes conservan su dirección", () => {
  for (const uri of [
    "https://images.unsplash.com/photo-1?w=400",
    `${PHOTO}?w=320`,
    "https://api.aparta.app/uploads/otra.jpg",
    "file:///foto.jpg",
    "",
  ])
    assert.equal(thumbnailUrl(uri, 160), uri);
});
