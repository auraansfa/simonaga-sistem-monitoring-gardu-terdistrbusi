const express = require("express");
const { Prisma } = require("@prisma/client");
const prisma = require("../config/prisma");

const SKIP_FIELDS = /^(created|updated)_?at$/i;

function toCamel(s) {
  return s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
}

function createCrudModule({ model, fieldMap = {} }) {
  const meta = Prisma.dmmf.datamodel.models.find((m) => m.name === model);
  if (!meta) {
    throw new Error(`Model Prisma "${model}" tidak ditemukan di schema.prisma`);
  }

  const delegate = prisma[model.charAt(0).toLowerCase() + model.slice(1)];
  const idField = meta.fields.find((f) => f.isId);
  const fieldsByName = Object.fromEntries(meta.fields.map((f) => [f.name, f]));
  const dataFields = meta.fields.filter(
    (f) => f.kind === "scalar" && !f.isId && !SKIP_FIELDS.test(f.name),
  );

  const frontendKey = (name) => fieldMap[name] || toCamel(name);

  function parseId(id) {
    if (idField.type === "BigInt") return BigInt(id);
    if (idField.type === "Int") return parseInt(id, 10);
    return String(id);
  }

  // Database -> Frontend
  function convertValue(field, value) {
    if (typeof value === "bigint") return value.toString();
    if (value instanceof Date) {
      const iso = value.toISOString();
      // Kolom TIME dari Postgres datang sebagai 1970-01-01THH:MM:SS
      if (iso.startsWith("1970-01-01")) return iso.slice(11, 16); // HH:MM
      // Kolom DATE datang sebagai YYYY-MM-DDT00:00:00.000Z
      if (iso.endsWith("T00:00:00.000Z")) return iso.slice(0, 10); // YYYY-MM-DD
      return iso;
    }
    if (
      value !== null &&
      typeof value === "object" &&
      typeof value.toNumber === "function"
    ) {
      return value.toNumber(); // Decimal -> Number
    }
    return value;
  }

  function toFrontend(row) {
    if (!row) return null;
    const out = {};
    for (const [key, value] of Object.entries(row)) {
      out[frontendKey(key)] = convertValue(fieldsByName[key], value);
    }
    return out;
  }

  // Frontend -> Database
  function coerce(field, value) {
    switch (field.type) {
      case "Int":
        return parseInt(value, 10);
      case "Float":
      case "Decimal":
        return Number(value);
      case "BigInt":
        return BigInt(value);
      case "DateTime": {
        const str = String(value).trim();
        let hasil;
        if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(str)) {
          // Format jam: "09:00" atau "09:00:30"
          const lengkap = str.length <= 5 ? `${str}:00` : str;
          const [h, m, s] = lengkap.split(":");
          hasil = new Date(`1970-01-01T${h.padStart(2, "0")}:${m}:${s}Z`);
        } else {
          hasil = new Date(str);
        }
        if (isNaN(hasil.getTime())) {
          throw new Error(
            `Nilai tidak valid untuk kolom "${field.name}": ${value}`,
          );
        }
        return hasil;
      }
      case "Boolean":
        return value === true || value === "true";
      default:
        return value;
    }
  }

  function toDatabase(body = {}) {
    const data = {};
    for (const field of dataFields) {
      const candidates = [
        field.name,
        frontendKey(field.name),
        toCamel(field.name),
      ];
      const key = candidates.find((k) => body[k] !== undefined);
      if (key === undefined) continue;

      const value = body[key];
      if (value === null || value === "") {
        if (!field.isRequired) data[field.name] = null;
        continue;
      }
      data[field.name] = coerce(field, value);
    }
    return data;
  }

  const router = express.Router();

  router.get("/", async (req, res) => {
    try {
      const rows = await delegate.findMany({
        orderBy: { [idField.name]: "asc" },
      });
      res.json({ success: true, data: rows.map(toFrontend) });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  router.get("/:id", async (req, res) => {
    try {
      const row = await delegate.findUnique({
        where: { [idField.name]: parseId(req.params.id) },
      });
      if (!row) {
        return res
          .status(404)
          .json({ success: false, message: "Data tidak ditemukan" });
      }
      res.json({ success: true, data: toFrontend(row) });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  router.post("/", async (req, res) => {
    try {
      const row = await delegate.create({ data: toDatabase(req.body) });
      res.status(201).json({ success: true, data: toFrontend(row) });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  });

  router.put("/:id", async (req, res) => {
    try {
      const row = await delegate.update({
        where: { [idField.name]: parseId(req.params.id) },
        data: toDatabase(req.body),
      });
      res.json({ success: true, data: toFrontend(row) });
    } catch (err) {
      const status = err.code === "P2025" ? 404 : 400;
      res.status(status).json({ success: false, message: err.message });
    }
  });

  router.delete("/:id", async (req, res) => {
    try {
      await delegate.delete({
        where: { [idField.name]: parseId(req.params.id) },
      });
      res.json({ success: true, message: "Data berhasil dihapus" });
    } catch (err) {
      const status = err.code === "P2025" ? 404 : 400;
      res.status(status).json({ success: false, message: err.message });
    }
  });

  return router;
}

module.exports = createCrudModule;
