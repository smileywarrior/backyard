// server/index.ts
import express2 from "express";

// server/routes.ts
import { createServer } from "http";

// server/firebaseStorage.ts
import { initializeApp } from "firebase/app";
import { getDatabase, ref, get, set, remove, query, orderByChild, equalTo, update } from "firebase/database";
import { randomUUID } from "crypto";
var firebaseConfig = {
  apiKey: "AIzaSyC56P2kOni2ejBebs6ft3-wLk25i7lG1KE",
  authDomain: "heavy-82776.firebaseapp.com",
  databaseURL: "https://heavy-82776-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "heavy-82776",
  storageBucket: "heavy-82776.firebasestorage.app",
  messagingSenderId: "322012290556",
  appId: "1:322012290556:web:53962170a05cd33cd26679",
  measurementId: "G-38TVZVYMVR"
};
var app = initializeApp(firebaseConfig);
var database = getDatabase(app);
var FirebaseStorage = class {
  constructor() {
    console.log("Firebase Storage initialized");
  }
  getUsersRef() {
    return ref(database, "users");
  }
  getListingsRef() {
    return ref(database, "listings");
  }
  getUserRef(id) {
    return ref(database, `users/${id}`);
  }
  getListingRef(id) {
    return ref(database, `listings/${id}`);
  }
  async getUser(id) {
    try {
      const snapshot = await get(this.getUserRef(id));
      if (snapshot.exists()) {
        return snapshot.val();
      }
      return void 0;
    } catch (error) {
      console.error("Error getting user:", error);
      throw error;
    }
  }
  async getUserByUsername(username) {
    try {
      const usersRef = this.getUsersRef();
      const q = query(usersRef, orderByChild("username"), equalTo(username));
      const snapshot = await get(q);
      if (snapshot.exists()) {
        const users2 = snapshot.val();
        for (const userId in users2) {
          if (users2[userId].username === username) {
            return users2[userId];
          }
        }
      }
      return void 0;
    } catch (error) {
      console.error("Error getting user by username:", error);
      throw error;
    }
  }
  async createUser(insertUser) {
    try {
      const id = randomUUID();
      const user = { ...insertUser, id };
      await set(this.getUserRef(id), user);
      return user;
    } catch (error) {
      console.error("Error creating user:", error);
      throw error;
    }
  }
  async getAllListings() {
    try {
      const snapshot = await get(this.getListingsRef());
      if (snapshot.exists()) {
        const listings2 = snapshot.val();
        return Object.values(listings2).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      return [];
    } catch (error) {
      console.error("Error getting all listings:", error);
      throw error;
    }
  }
  async getListing(id) {
    try {
      const snapshot = await get(this.getListingRef(id));
      if (snapshot.exists()) {
        return snapshot.val();
      }
      return void 0;
    } catch (error) {
      console.error("Error getting listing:", error);
      throw error;
    }
  }
  async createListing(insertListing) {
    try {
      const id = randomUUID();
      const now = /* @__PURE__ */ new Date();
      const listing = {
        ...insertListing,
        id,
        createdAt: now,
        updatedAt: now,
        bedrooms: insertListing.bedrooms ?? null,
        bathrooms: insertListing.bathrooms ?? null,
        sqft: insertListing.sqft ?? null,
        images: insertListing.images ?? null
      };
      await set(this.getListingRef(id), listing);
      return listing;
    } catch (error) {
      console.error("Error creating listing:", error);
      throw error;
    }
  }
  async updateListing(id, updates) {
    try {
      const existing = await this.getListing(id);
      if (!existing) return void 0;
      const updated = {
        ...existing,
        ...updates,
        updatedAt: /* @__PURE__ */ new Date(),
        bedrooms: updates.bedrooms ?? existing.bedrooms,
        bathrooms: updates.bathrooms ?? existing.bathrooms,
        sqft: updates.sqft ?? existing.sqft,
        images: updates.images ?? existing.images
      };
      await update(this.getListingRef(id), updated);
      return updated;
    } catch (error) {
      console.error("Error updating listing:", error);
      throw error;
    }
  }
  async deleteListing(id) {
    try {
      const listingRef = this.getListingRef(id);
      await remove(listingRef);
      return true;
    } catch (error) {
      console.error("Error deleting listing:", error);
      throw error;
    }
  }
  async searchListings(searchQuery) {
    try {
      const allListings = await this.getAllListings();
      const lowercaseQuery = searchQuery.toLowerCase();
      return allListings.filter(
        (listing) => listing.title.toLowerCase().includes(lowercaseQuery) || listing.description.toLowerCase().includes(lowercaseQuery) || listing.location.toLowerCase().includes(lowercaseQuery)
      );
    } catch (error) {
      console.error("Error searching listings:", error);
      throw error;
    }
  }
};
var firebaseStorage = new FirebaseStorage();

// shared/schema.ts
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
var users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull()
});
var listings = pgTable("listings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  price: integer("price").notNull(),
  location: text("location").notNull(),
  latitude: text("latitude").notNull().default("0"),
  longitude: text("longitude").notNull().default("0"),
  type: text("type").notNull(),
  // "For Sale" or "For Rent"
  bedrooms: integer("bedrooms"),
  bathrooms: integer("bathrooms"),
  sqft: integer("sqft"),
  images: text("images").array().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true
});
var insertListingSchema = createInsertSchema(listings).omit({
  id: true,
  createdAt: true,
  updatedAt: true
}).extend({
  type: z.enum(["For Sale", "For Rent", "Land"])
});

// server/routes.ts
import { z as z2 } from "zod";
async function registerRoutes(app3) {
  app3.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
      }
      const user = await firebaseStorage.getUserByUsername(username);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      res.json({ user: { id: user.id, username: user.username } });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });
  app3.post("/api/auth/signup", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
      }
      const existingUser = await firebaseStorage.getUserByUsername(username);
      if (existingUser) {
        return res.status(409).json({ message: "Username already exists" });
      }
      const newUser = await firebaseStorage.createUser({ username, password });
      res.status(201).json({ user: { id: newUser.id, username: newUser.username } });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });
  app3.get("/api/listings", async (req, res) => {
    try {
      const listings2 = await firebaseStorage.getAllListings();
      res.json(listings2);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch listings" });
    }
  });
  app3.get("/api/listings/:id", async (req, res) => {
    try {
      const listing = await firebaseStorage.getListing(req.params.id);
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
      res.json(listing);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch listing" });
    }
  });
  app3.get("/api/listings/search/:query", async (req, res) => {
    try {
      const listings2 = await firebaseStorage.searchListings(req.params.query);
      res.json(listings2);
    } catch (error) {
      res.status(500).json({ message: "Failed to search listings" });
    }
  });
  app3.post("/api/listings", async (req, res) => {
    try {
      const validatedData = insertListingSchema.parse(req.body);
      const listing = await firebaseStorage.createListing(validatedData);
      res.status(201).json(listing);
    } catch (error) {
      if (error instanceof z2.ZodError) {
        return res.status(400).json({ message: "Invalid listing data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create listing" });
    }
  });
  app3.put("/api/listings/:id", async (req, res) => {
    try {
      const validatedData = insertListingSchema.partial().parse(req.body);
      const listing = await firebaseStorage.updateListing(req.params.id, validatedData);
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
      res.json(listing);
    } catch (error) {
      if (error instanceof z2.ZodError) {
        return res.status(400).json({ message: "Invalid listing data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update listing" });
    }
  });
  app3.delete("/api/listings/:id", async (req, res) => {
    try {
      const deleted = await firebaseStorage.deleteListing(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Listing not found" });
      }
      res.json({ message: "Listing deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete listing" });
    }
  });
  app3.post("/api/contact", async (req, res) => {
    try {
      const { name, email, phone, message, listingId } = req.body;
      if (!name || !email || !message) {
        return res.status(400).json({ message: "Name, email, and message are required" });
      }
      console.log("Contact form submission:", { name, email, phone, message, listingId });
      res.json({ message: "Contact form submitted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to submit contact form" });
    }
  });
  const httpServer = createServer(app3);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app3, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app3.use(vite.middlewares);
  app3.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app3) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app3.use(express.static(distPath));
  app3.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
import * as functions from "firebase-functions";
var app2 = express2();
app2.use(express2.json({ limit: "10mb" }));
app2.use(express2.urlencoded({ extended: false }));
app2.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app2);
  app2.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app2.get("env") === "development") {
    await setupVite(app2, server);
  } else {
    serveStatic(app2);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen(port, "127.0.0.1", () => {
    log(`serving on port ${port}`);
  });
})();
var api = functions.https.onRequest(app2);
export {
  api
};
