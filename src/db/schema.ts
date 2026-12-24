import { relations } from "drizzle-orm";
import {
  boolean,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
});

export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  address: text("address"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const serviceItems = pgTable("service_items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  basePrice: numeric("base_price", { precision: 12, scale: 2 })
    .default("0")
    .notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const equipment = pgTable("equipment", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  brand: text("brand"),
  model: text("model"),
  serial: text("serial"),
  warrantyUntil: timestamp("warranty_until"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const parts = pgTable("parts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category"),
  stock: integer("stock").default(0).notNull(),
  minStock: integer("min_stock").default(0).notNull(),
  costPrice: numeric("cost_price", { precision: 12, scale: 2 })
    .default("0")
    .notNull(),
  salePrice: numeric("sale_price", { precision: 12, scale: 2 })
    .default("0")
    .notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id),
  serviceItemId: integer("service_item_id").references(() => serviceItems.id),
  equipmentId: integer("equipment_id").references(() => equipment.id),
  userId: integer("user_id").references(() => users.id),
  device: text("device").notNull(),
  brand: text("brand"),
  model: text("model"),
  serial: text("serial"),
  issue: text("issue").notNull(),
  status: text("status").default("ABERTA").notNull(),
  priority: text("priority").default("NORMAL").notNull(),
  estimatedCost: numeric("estimated_cost", { precision: 12, scale: 2 }),
  finalCost: numeric("final_cost", { precision: 12, scale: 2 }),
  expectedDate: timestamp("expected_date"),
  deliveredAt: timestamp("delivered_at"),
  entryDate: timestamp("entry_date"),
  exitDate: timestamp("exit_date"),
  internalNotes: text("internal_notes"),
  diagnosis: text("diagnosis"),
  cause: text("cause"),
  solution: text("solution"),
  warrantyUntil: timestamp("warranty_until"),
  paymentStatus: text("payment_status").default("PENDENTE").notNull(),
  paymentMethod: text("payment_method"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const orderParts = pgTable(
  "order_parts",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "cascade" }),
    partId: integer("part_id")
      .notNull()
      .references(() => parts.id),
    quantity: integer("quantity").default(1).notNull(),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2 })
      .default("0")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("order_parts_order_id_part_id_idx").on(
      table.orderId,
      table.partId
    ),
  ]
);

export const orderPhotos = pgTable("order_photos", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orderItems.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  caption: text("caption"),
  dataBase64: text("data_base64").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // ENTRADA | SAIDA
  category: text("category").notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  date: timestamp("date").defaultNow().notNull(),
  method: text("method"),
  orderId: integer("order_id").references(() => orderItems.id, {
    onDelete: "set null",
  }),
  userId: integer("user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  name: text("name").default("TechAssist").notNull(),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  orders: many(orderItems),
  transactions: many(transactions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const clientsRelations = relations(clients, ({ many }) => ({
  orders: many(orderItems),
  equipment: many(equipment),
}));

export const serviceItemsRelations = relations(serviceItems, ({ many }) => ({
  orders: many(orderItems),
}));

export const equipmentRelations = relations(equipment, ({ one, many }) => ({
  client: one(clients, {
    fields: [equipment.clientId],
    references: [clients.id],
  }),
  orders: many(orderItems),
}));

export const partsRelations = relations(parts, ({ many }) => ({
  orderParts: many(orderParts),
}));

export const orderItemsRelations = relations(orderItems, ({ one, many }) => ({
  client: one(clients, {
    fields: [orderItems.clientId],
    references: [clients.id],
  }),
  serviceItem: one(serviceItems, {
    fields: [orderItems.serviceItemId],
    references: [serviceItems.id],
  }),
  equipment: one(equipment, {
    fields: [orderItems.equipmentId],
    references: [equipment.id],
  }),
  user: one(users, {
    fields: [orderItems.userId],
    references: [users.id],
  }),
  orderParts: many(orderParts),
  orderPhotos: many(orderPhotos),
  transactions: many(transactions),
}));

export const orderPartsRelations = relations(orderParts, ({ one }) => ({
  order: one(orderItems, {
    fields: [orderParts.orderId],
    references: [orderItems.id],
  }),
  part: one(parts, {
    fields: [orderParts.partId],
    references: [parts.id],
  }),
}));

export const orderPhotosRelations = relations(orderPhotos, ({ one }) => ({
  order: one(orderItems, {
    fields: [orderPhotos.orderId],
    references: [orderItems.id],
  }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  order: one(orderItems, {
    fields: [transactions.orderId],
    references: [orderItems.id],
  }),
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
}));
