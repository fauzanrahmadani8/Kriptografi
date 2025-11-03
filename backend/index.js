const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
app.use(cors());
app.use(express.json());

// Pastikan folder uploads ada
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");

// Setup multer (terima semua jenis file)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

// Fungsi enkripsi dengan ChaCha20-Poly1305
function encryptChaCha20Poly1305(data, key) {
  const iv = crypto.randomBytes(12);
  const cipherKey = crypto.createHash("sha256").update(key).digest();
  const cipher = crypto.createCipheriv("chacha20-poly1305", cipherKey, iv, { authTagLength: 16 });

  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const tag = cipher.getAuthTag();

  return Buffer.concat([iv, tag, encrypted]); // iv (12) + tag (16) + data
}

// Fungsi dekripsi dengan ChaCha20-Poly1305
function decryptChaCha20Poly1305(data, key) {
  const iv = data.slice(0, 12);
  const tag = data.slice(12, 28);
  const encryptedData = data.slice(28);

  const cipherKey = crypto.createHash("sha256").update(key).digest();
  const decipher = crypto.createDecipheriv("chacha20-poly1305", cipherKey, iv, { authTagLength: 16 });
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(encryptedData), decipher.final()]);
  return decrypted;
}

// 🔐 ENKRIPSI
app.post("/encrypt-file", upload.single("file"), (req, res) => {
  const { key, algorithm } = req.body;
  if (!req.file || !key || !algorithm) {
    return res.status(400).json({ error: "Missing file, key, or algorithm" });
  }

  try {
    const fileBuffer = fs.readFileSync(req.file.path);
    const encryptedBuffer = encryptChaCha20Poly1305(fileBuffer, key);

    const outputPath = `uploads/encrypted-${Date.now()}-${req.file.originalname}.enc`;
    fs.writeFileSync(outputPath, encryptedBuffer);

    res.json({ filePath: outputPath.replace("uploads/", "") });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🔓 DEKRIPSI
app.post("/decrypt-file", upload.single("file"), (req, res) => {
  const { key, algorithm } = req.body;
  if (!req.file || !key || !algorithm) {
    return res.status(400).json({ error: "Missing file, key, or algorithm" });
  }

  try {
    const fileBuffer = fs.readFileSync(req.file.path);
    const decryptedBuffer = decryptChaCha20Poly1305(fileBuffer, key);

    const originalName = req.file.originalname.replace(/\.enc$/, "");
    const outputPath = `uploads/decrypted-${Date.now()}-${originalName}`;
    fs.writeFileSync(outputPath, decryptedBuffer);

    res.json({ filePath: outputPath.replace("uploads/", "") });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 📥 DOWNLOAD
app.get("/download/:filePath", (req, res) => {
  const filePath = `uploads/${req.params.filePath}`;
  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).json({ error: "File not found" });
  }
});

app.listen(3000, () => console.log("✅ Backend running on http://localhost:3000"));
