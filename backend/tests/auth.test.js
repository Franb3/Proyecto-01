import { test, describe, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../app.js";
import { startTestDB, stopTestDB, clearTestDB } from "./helpers/testDb.js";

const app = createApp();

describe("Auth: /api/users", () => {
  before(startTestDB);
  after(stopTestDB);
  beforeEach(clearTestDB);

  test("registra un usuario nuevo y devuelve un token", async () => {
    const res = await request(app).post("/api/users/register").send({
      username: "Ana",
      email: "ana@example.com",
      password: "secreta123",
    });

    assert.equal(res.status, 201);
    assert.ok(res.body.token, "debería devolver un token JWT");
    assert.equal(res.body.user.username, "Ana");
    // La contraseña nunca debe viajar de vuelta en la respuesta.
    assert.equal(res.body.user.password, undefined);
  });

  test("rechaza el registro si falta un campo obligatorio", async () => {
    const res = await request(app).post("/api/users/register").send({
      email: "sin-nombre@example.com",
      password: "secreta123",
    });

    assert.equal(res.status, 400);
  });

  test("rechaza el registro con un correo ya usado", async () => {
    await request(app).post("/api/users/register").send({
      username: "Ana",
      email: "duplicado@example.com",
      password: "secreta123",
    });

    const res = await request(app).post("/api/users/register").send({
      username: "Ana2",
      email: "duplicado@example.com",
      password: "otraClave123",
    });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /ya está registrado/i);
  });

  test("permite iniciar sesión con credenciales correctas", async () => {
    await request(app).post("/api/users/register").send({
      username: "Beto",
      email: "beto@example.com",
      password: "secreta123",
    });

    const res = await request(app).post("/api/users/login").send({
      email: "beto@example.com",
      password: "secreta123",
    });

    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  test("rechaza el login con contraseña incorrecta", async () => {
    await request(app).post("/api/users/register").send({
      username: "Beto",
      email: "beto2@example.com",
      password: "secreta123",
    });

    const res = await request(app).post("/api/users/login").send({
      email: "beto2@example.com",
      password: "claveIncorrecta",
    });

    assert.equal(res.status, 401);
  });
});
