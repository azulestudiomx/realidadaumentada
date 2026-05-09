import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ 
  storage,
  limits: { fileSize: 70 * 1024 * 1024 } // 70MB limit
});

async function startServer() {
  const app = express();
  const PORT = 3005;

  app.use(express.json());

  // Serving uploads statically
  app.use("/uploads", express.static(uploadDir));

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Campeche AR Server Running" });
  });

  // Assets Management API
  app.get("/api/assets", (req, res) => {
    try {
      const files = fs.readdirSync(uploadDir);
      const assets = files.map(file => ({
        title: file,
        size: (fs.statSync(path.join(uploadDir, file)).size / (1024 * 1024)).toFixed(2) + "MB",
        url: `/uploads/${file}`
      }));
      res.json(assets);
    } catch (error) {
      res.status(500).json({ error: "Failed to list assets" });
    }
  });

  app.post("/api/upload", upload.single("asset"), (req, res) => {
    try {
      if (!req.file) {
        console.error("Upload failed: No file part in request");
        return res.status(400).json({ error: "No file uploaded or invalid form field name" });
      }
      console.log(`File uploaded: ${req.file.filename} (${req.file.size} bytes)`);
      res.json({
        message: "File uploaded successfully",
        file: {
          title: req.file.filename,
          size: (req.file.size / (1024 * 1024)).toFixed(2) + "MB",
          url: `/uploads/${req.file.filename}`
        }
      });
    } catch (error) {
      console.error("Server error during upload:", error);
      res.status(500).json({ error: "Internal server error during upload" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Campeche AR Engine running at http://localhost:${PORT}`);
  });
}

startServer();
