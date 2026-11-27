import { test, describe, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../app.js";
import { startTestDB, stopTestDB, clearTestDB } from "./helpers/testDb.js";

const app = createApp();

// PNG de 1x1 píxel válido, suficiente para que sharp lo procese sin
// necesitar un archivo de imagen real en el repo.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64"
);

/* * Registra un usuario y devuelve { token, user }. */
async function registerUser(overrides = {}) {
  const res = await request(app)
    .post("/api/users/register")
    .send({
      username: "Usuario Test",
      email: `user${Date.now()}${Math.random()}@example.com`,
      password: "secreta123",
      ...overrides,
    });
  return res.body;
}

/* * Sube una obra de prueba con el token dado y devuelve la obra creada. */
async function createArt(token, title = "Obra de prueba") {
  const res = await request(app)
    .post("/api/art")
    .set("Authorization", `Bearer ${token}`)
    .field("title", title)
    .attach("image", TINY_PNG, "test.png");
  return res;
}

describe("CRUD: /api/art", () => {
  before(startTestDB);
  after(stopTestDB);
  beforeEach(clearTestDB);

  test("rechaza crear una obra sin estar logueado", async () => {
    const res = await request(app).post("/api/art").field("title", "Sin login").attach("image", TINY_PNG, "a.png");
    assert.equal(res.status, 401);
  });

  test("crea una obra estando logueado, con imagen", async () => {
    const { token } = await registerUser();
    const res = await createArt(token, "Mi primera obra");

    assert.equal(res.status, 201);
    assert.equal(res.body.title, "Mi primera obra");
    assert.ok(res.body.imageUrl.startsWith(`/api/art/${res.body._id}/image`));
    assert.equal(res.body.imageData, undefined, "el binario no debe viajar en el JSON");
    assert.equal(res.body.likesCount, 0);
  });

  test("sirve la imagen guardada en MongoDB", async () => {
    const { token } = await registerUser();
    const created = await createArt(token, "Con imagen");

    const res = await request(app).get(created.body.imageUrl);

    assert.equal(res.status, 200);
    assert.match(res.headers["content-type"], /image\/webp/);
  });

  test("rechaza crear una obra sin imagen", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .post("/api/art")
      .set("Authorization", `Bearer ${token}`)
      .field("title", "Sin imagen");

    assert.equal(res.status, 400);
  });

  test("lista obras con paginación", async () => {
    const { token } = await registerUser();
    await createArt(token, "Obra 1");
    await createArt(token, "Obra 2");
    await createArt(token, "Obra 3");

    const res = await request(app).get("/api/art").query({ page: 1, limit: 2 });

    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 2);
    assert.equal(res.body.total, 3);
    assert.equal(res.body.totalPages, 2);
  });

  test("busca obras por título", async () => {
    const { token } = await registerUser();
    await createArt(token, "Atardecer en la playa");
    await createArt(token, "Retrato al óleo");

    const res = await request(app).get("/api/art").query({ search: "atardecer" });

    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].title, "Atardecer en la playa");
  });

  test("filtra obras por dueño (vista Mis obras)", async () => {
    const alice = await registerUser({ username: "Alice", email: "alice@example.com" });
    const bob = await registerUser({ username: "Bob", email: "bob@example.com" });
    await createArt(alice.token, "Obra de Alice");
    await createArt(bob.token, "Obra de Bob");

    const res = await request(app).get("/api/art").query({ owner: alice.user.id });

    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].title, "Obra de Alice");
  });

  test("da y quita like, y cualquier usuario logueado puede hacerlo", async () => {
    const owner = await registerUser({ username: "Dueño", email: "owner@example.com" });
    const other = await registerUser({ username: "Otro", email: "other@example.com" });
    const created = await createArt(owner.token, "Obra con like");

    const liked = await request(app)
      .put(`/api/art/${created.body._id}/like`)
      .set("Authorization", `Bearer ${other.token}`);

    assert.equal(liked.status, 200);
    assert.equal(liked.body.likesCount, 1);
    assert.equal(liked.body.likedByMe, true);

    const unliked = await request(app)
      .put(`/api/art/${created.body._id}/like`)
      .set("Authorization", `Bearer ${other.token}`);

    assert.equal(unliked.body.likesCount, 0);
    assert.equal(unliked.body.likedByMe, false);
  });

  test("solo el dueño puede editar su obra", async () => {
    const owner = await registerUser({ username: "Dueño", email: "owner2@example.com" });
    const other = await registerUser({ username: "Otro", email: "other2@example.com" });
    const created = await createArt(owner.token, "Obra ajena");

    const res = await request(app)
      .put(`/api/art/${created.body._id}`)
      .set("Authorization", `Bearer ${other.token}`)
      .field("title", "Intento de edición");

    assert.equal(res.status, 403);
  });

  test("solo el dueño puede eliminar su obra", async () => {
    const owner = await registerUser({ username: "Dueño", email: "owner3@example.com" });
    const other = await registerUser({ username: "Otro", email: "other3@example.com" });
    const created = await createArt(owner.token, "Obra ajena 2");

    const forbidden = await request(app)
      .delete(`/api/art/${created.body._id}`)
      .set("Authorization", `Bearer ${other.token}`);
    assert.equal(forbidden.status, 403);

    const allowed = await request(app)
      .delete(`/api/art/${created.body._id}`)
      .set("Authorization", `Bearer ${owner.token}`);
    assert.equal(allowed.status, 200);
  });
});
