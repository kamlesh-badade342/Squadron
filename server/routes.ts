
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import MemoryStore from "memorystore";
import { assets, campaigns, users, verifications } from "@shared/schema";

const SessionStore = MemoryStore(session);

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === AUTHENTICATION & SESSION ===
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "dev_secret",
      resave: false,
      saveUninitialized: false,
      store: new SessionStore({
        checkPeriod: 86400000,
      }),
      cookie: {
        secure: app.get("env") === "production",
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
    })
  );

  // === SEED DATA ===
  await seedDatabase();

  // === AUTH ROUTES ===
  app.post(api.auth.login.path, async (req, res) => {
    const { role, username } = req.body;
    // Simple demo login logic
    let user;
    if (role === 'finance') {
      user = await storage.getUserByUsername('sarah.chen');
    } else if (role === 'manager') {
      user = await storage.getUserByUsername('michael.torres');
    } else if (role === 'employee') {
      // For employee, default to Emily for demo, or match username if provided
      user = await storage.getUserByUsername('emily.johnson');
    }

    if (user) {
      (req.session as any).userId = user.id;
      res.json(user);
    } else {
      res.status(401).json({ message: "Invalid credentials" });
    }
  });

  app.get(api.auth.me.path, async (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).send();
    const user = await storage.getUser(userId);
    if (user) res.json(user);
    else res.status(401).send();
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out" });
    });
  });

  // === DASHBOARD ROUTES ===
  app.get(api.dashboard.stats.path, async (req, res) => {
    // Mock stats based on screenshots
    res.json({
      totalAssets: 4,
      verificationCompleted: 23, // 23%
      pendingVerifications: 1,
      exceptions: 1,
    });
  });

  // === ASSET ROUTES ===
  app.get(api.assets.list.path, async (req, res) => {
    const assets = await storage.getAssets();
    res.json(assets);
  });

  app.post(api.assets.create.path, async (req, res) => {
    try {
      const input = api.assets.create.input.parse(req.body);
      const asset = await storage.createAsset(input);
      res.status(201).json(asset);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch(api.assets.update.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.assets.update.input.parse(req.body);
      const asset = await storage.updateAsset(id, input);
      res.json(asset);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.assets.delete.path, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteAsset(id);
    res.status(204).send();
  });

  app.get(api.reports.get.path, async (req, res) => {
    const type = req.params.type;
    if (type === 'reconciliation') {
      res.json([
        { serviceTag: 'ST-LT-2024-001', sapStatus: 'Active', verifiedStatus: 'Verified', match: true },
        { serviceTag: 'ST-LT-2024-002', sapStatus: 'Active', verifiedStatus: 'Pending', match: false },
      ]);
    } else if (type === 'status') {
      res.json([
        { month: 'Jan', rate: 85 },
        { month: 'Feb', rate: 92 },
      ]);
    } else if (type === 'exceptions') {
      res.json([
        { serviceTag: 'ST-MN-2024-003', issue: 'Missing physical tag', severity: 'High' },
      ]);
    } else {
      res.status(404).json({ message: "Report not found" });
    }
  });

  // === CAMPAIGN ROUTES ===
  app.get(api.campaigns.list.path, async (req, res) => {
    const campaigns = await storage.getCampaigns();
    res.json(campaigns);
  });

  app.get(api.campaigns.getActive.path, async (req, res) => {
    const campaign = await storage.getActiveCampaign();
    if (!campaign) return res.status(404).json({ message: "No active campaign" });
    res.json(campaign);
  });

  // === VERIFICATION ROUTES ===
  app.get(api.verifications.list.path, async (req, res) => {
    const verifications = await storage.getVerifications();
    res.json(verifications);
  });

  app.post(api.verifications.submit.path, async (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const input = api.verifications.submit.input.parse(req.body);
    
    // Create verification record
    const verification = await storage.createVerification({
      campaignId: input.campaignId,
      userId: userId,
      status: "Verified",
      submittedAt: new Date(),
      reviewedAt: null,
      notes: null,
    } as any);

    // Create items
    await storage.createVerificationItems(input.items.map(item => ({
      verificationId: verification.id,
      assetId: item.assetId,
      peripheralName: item.peripheralName,
      isPresent: item.isPresent,
      photoUrl: item.photoUrl,
      status: "Verified",
    } as any)));

    res.status(201).json(verification);
  });

  return httpServer;
}

async function seedDatabase() {
  const existingUsers = await storage.getUserByUsername("sarah.chen");
  if (existingUsers) return; // Already seeded

  // 1. Create Users
  const finance = await storage.createUser({
    username: "sarah.chen",
    password: "password", // In real app, hash this
    role: "finance",
    name: "Sarah Chen",
    department: "Finance",
    avatar: "SC"
  } as any);

  const manager = await storage.createUser({
    username: "michael.torres",
    password: "password",
    role: "manager",
    name: "Michael Torres",
    department: "IT Asset Management",
    avatar: "MT"
  } as any);

  const emily = await storage.createUser({
    username: "emily.johnson",
    password: "password",
    role: "employee",
    name: "Emily Johnson",
    department: "Engineering",
    avatar: "EJ"
  } as any);

  const james = await storage.createUser({
    username: "james.wilson",
    password: "password",
    role: "employee",
    name: "James Wilson",
    department: "Engineering",
    avatar: "JW"
  } as any);

  const lisa = await storage.createUser({
    username: "lisa.anderson",
    password: "password",
    role: "employee",
    name: "Lisa Anderson",
    department: "Marketing",
    avatar: "LA"
  } as any);

  // 2. Create Assets
  const laptop1 = await storage.createAsset({
    serviceTag: "ST-LT-2024-001",
    name: "Dell Latitude 5540",
    type: "Laptop",
    model: "Dell Latitude 5540",
    cost: 1200,
    purchaseDate: new Date("2024-01-15"),
    status: "Assigned",
    assignedToId: emily.id,
    specs: { processor: "i7", ram: "32GB" }
  } as any);

  await storage.createAsset({
    serviceTag: "ST-MB-2024-004",
    name: "iPhone 15 Pro",
    type: "Mobile",
    model: "iPhone 15 Pro",
    cost: 999,
    purchaseDate: new Date("2024-02-10"),
    status: "Assigned",
    assignedToId: emily.id,
    specs: { storage: "256GB" }
  } as any);

  await storage.createAsset({
    serviceTag: "ST-LT-2024-002",
    name: "HP EliteBook 840",
    type: "Laptop",
    model: "HP EliteBook 840 G10",
    cost: 1400,
    purchaseDate: new Date("2024-05-12"),
    status: "Assigned",
    assignedToId: james.id,
    specs: { processor: "i5", ram: "16GB" }
  } as any);

  await storage.createAsset({
    serviceTag: "ST-MN-2024-003",
    name: "LG UltraWide 34\"",
    type: "Monitor",
    model: "LG 34WP65C-B",
    cost: 650,
    purchaseDate: new Date("2024-07-22"),
    status: "Assigned",
    assignedToId: lisa.id,
    specs: { resolution: "3440 x 1440" }
  } as any);

  // 3. Create Campaign
  const campaign = await storage.createCampaign({
    name: "Q4 2024 Annual Audit",
    status: "Active",
    startDate: new Date("2024-12-01"),
    endDate: new Date("2025-01-31"),
    totalEmployees: 245,
    verifiedCount: 156
  } as any);

  // 4. Create Verifications (to match dashboard stats)
  // Emily - Verified
  await storage.createVerification({
    campaignId: campaign.id,
    userId: emily.id,
    status: "Verified",
    submittedAt: new Date("2025-01-10"),
  } as any);

  // James - Pending
  await storage.createVerification({
    campaignId: campaign.id,
    userId: james.id,
    status: "Pending",
    submittedAt: null,
  } as any);

  // Lisa - Overdue
  await storage.createVerification({
    campaignId: campaign.id,
    userId: lisa.id,
    status: "Overdue",
    submittedAt: null,
  } as any);
}
