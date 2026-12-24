import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNotNull,
  lt,
  ne,
  notInArray,
  or,
  sql,
  sum,
  type SQL,
} from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  clients,
  equipment,
  orderItems,
  orderParts,
  parts,
  serviceItems,
  sessions,
  settings,
  transactions,
  users,
} from "../db/schema.ts";

type DbOrTx = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];
type NumericInput = number | string | { toString(): string } | null | undefined;
type OrderDir = "asc" | "desc";

function toNumeric(val: NumericInput): string | null {
  if (val === null || val === undefined) return null;
  const n = Number(val.toString());
  return Number.isFinite(n) ? String(n) : null;
}

function toRequiredNumeric(val: NumericInput): string {
  return toNumeric(val) ?? "0";
}

function wrapDbError(context: string, error: unknown): never {
  console.error(`[Cloud SQL][${context}] Database operation failed:`, error);
  throw new Error("Database query failed. Please try again later.", {
    cause: error,
  });
}

function buildOrderConditions(
  where?: Record<string, unknown>
): SQL | undefined {
  if (!where) return undefined;
  const conditions: SQL[] = [];

  if (typeof where.status === "string") {
    conditions.push(eq(orderItems.status, where.status));
  } else if (
    where.status &&
    typeof where.status === "object" &&
    "notIn" in where.status &&
    Array.isArray((where.status as { notIn?: unknown }).notIn)
  ) {
    const vals = (where.status as { notIn: string[] }).notIn;
    if (vals.length > 0) conditions.push(notInArray(orderItems.status, vals));
  }

  if (typeof where.clientId === "number") {
    conditions.push(eq(orderItems.clientId, where.clientId));
  }
  if (typeof where.serviceItemId === "number") {
    conditions.push(eq(orderItems.serviceItemId, where.serviceItemId));
  }
  if (typeof where.equipmentId === "number") {
    conditions.push(eq(orderItems.equipmentId, where.equipmentId));
  }

  if (typeof where.paymentStatus === "string") {
    conditions.push(eq(orderItems.paymentStatus, where.paymentStatus));
  } else if (
    where.paymentStatus &&
    typeof where.paymentStatus === "object" &&
    "not" in where.paymentStatus
  ) {
    const val = (where.paymentStatus as { not: string }).not;
    conditions.push(ne(orderItems.paymentStatus, val));
  }

  if (
    where.finalCost &&
    typeof where.finalCost === "object" &&
    "not" in where.finalCost &&
    (where.finalCost as { not: unknown }).not === null
  ) {
    conditions.push(isNotNull(orderItems.finalCost));
  }

  if (
    where.expectedDate &&
    typeof where.expectedDate === "object" &&
    "lt" in where.expectedDate &&
    (where.expectedDate as { lt: unknown }).lt instanceof Date
  ) {
    conditions.push(
      lt(orderItems.expectedDate, (where.expectedDate as { lt: Date }).lt)
    );
  }

  if (Array.isArray(where.OR)) {
    const orConds: SQL[] = [];
    for (const clause of where.OR) {
      if (!clause || typeof clause !== "object") continue;
      const c = clause as Record<string, unknown>;
      if (
        c.code &&
        typeof c.code === "object" &&
        "contains" in (c.code as Record<string, unknown>)
      ) {
        const q = String((c.code as { contains: unknown }).contains ?? "");
        orConds.push(ilike(orderItems.code, `%${q}%`));
      }
      if (
        c.device &&
        typeof c.device === "object" &&
        "contains" in (c.device as Record<string, unknown>)
      ) {
        const q = String((c.device as { contains: unknown }).contains ?? "");
        orConds.push(ilike(orderItems.device, `%${q}%`));
      }
      if (
        c.brand &&
        typeof c.brand === "object" &&
        "contains" in (c.brand as Record<string, unknown>)
      ) {
        const q = String((c.brand as { contains: unknown }).contains ?? "");
        orConds.push(ilike(orderItems.brand, `%${q}%`));
      }
      if (
        c.model &&
        typeof c.model === "object" &&
        "contains" in (c.model as Record<string, unknown>)
      ) {
        const q = String((c.model as { contains: unknown }).contains ?? "");
        orConds.push(ilike(orderItems.model, `%${q}%`));
      }
      if (
        c.issue &&
        typeof c.issue === "object" &&
        "contains" in (c.issue as Record<string, unknown>)
      ) {
        const q = String((c.issue as { contains: unknown }).contains ?? "");
        orConds.push(ilike(orderItems.issue, `%${q}%`));
      }
      if (c.client && typeof c.client === "object") {
        const cl = c.client as Record<string, unknown>;
        if (
          cl.name &&
          typeof cl.name === "object" &&
          "contains" in (cl.name as Record<string, unknown>)
        ) {
          const q = String((cl.name as { contains: unknown }).contains ?? "");
          orConds.push(ilike(clients.name, `%${q}%`));
        }
        if (
          cl.phone &&
          typeof cl.phone === "object" &&
          "contains" in (cl.phone as Record<string, unknown>)
        ) {
          const q = String((cl.phone as { contains: unknown }).contains ?? "");
          orConds.push(ilike(clients.phone, `%${q}%`));
        }
      }
    }
    if (orConds.length > 0) {
      const combined = or(...orConds);
      if (combined) conditions.push(combined);
    }
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

function buildModels(conn: DbOrTx) {
  return {
    user: {
      findUnique: async ({
        where,
      }: {
        where: { id?: number; email?: string; uid?: string };
      }) => {
        try {
          const cond =
            where.id !== undefined
              ? eq(users.id, where.id)
              : where.uid !== undefined
                ? eq(users.uid, where.uid)
                : eq(users.email, where.email ?? "");
          const [row] = await conn.select().from(users).where(cond).limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("user.findUnique", err);
        }
      },
      findFirst: async () => {
        try {
          const [row] = await conn.select().from(users).limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("user.findFirst", err);
        }
      },
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { email: string };
        update: { name?: string; passwordHash?: string | null; uid?: string };
        create: {
          uid?: string;
          name: string;
          email: string;
          passwordHash?: string | null;
        };
      }) => {
        try {
          const email = where.email.toLowerCase();
          const [row] = await conn
            .insert(users)
            .values({
              uid: create.uid ?? `local:${email}`,
              name: create.name,
              email,
              passwordHash: create.passwordHash ?? null,
            })
            .onConflictDoUpdate({
              target: users.email,
              set: {
                ...(update.name !== undefined ? { name: update.name } : {}),
                ...(update.passwordHash !== undefined
                  ? { passwordHash: update.passwordHash }
                  : {}),
                ...(update.uid !== undefined ? { uid: update.uid } : {}),
              },
            })
            .returning();
          return row;
        } catch (err) {
          wrapDbError("user.upsert", err);
        }
      },
    },

    session: {
      create: async ({
        data,
      }: {
        data: { id: string; userId: number; expiresAt: Date };
      }) => {
        try {
          const [row] = await conn.insert(sessions).values(data).returning();
          return row;
        } catch (err) {
          wrapDbError("session.create", err);
        }
      },
      findUnique: async ({
        where,
      }: {
        where: { id: string };
        include?: Record<string, unknown>;
      }) => {
        try {
          const [row] = await conn
            .select({
              id: sessions.id,
              userId: sessions.userId,
              expiresAt: sessions.expiresAt,
              user: {
                id: users.id,
                name: users.name,
                email: users.email,
              },
            })
            .from(sessions)
            .innerJoin(users, eq(sessions.userId, users.id))
            .where(eq(sessions.id, where.id))
            .limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("session.findUnique", err);
        }
      },
      deleteMany: async ({ where }: { where?: { id?: string } }) => {
        try {
          if (where?.id) {
            await conn.delete(sessions).where(eq(sessions.id, where.id));
          } else {
            await conn.delete(sessions);
          }
          return { count: 1 };
        } catch (err) {
          wrapDbError("session.deleteMany", err);
        }
      },
    },

    client: {
      findMany: async ({
        orderBy,
      }: {
        orderBy?: { name?: OrderDir };
        include?: Record<string, unknown>;
        select?: Record<string, unknown>;
      } = {}) => {
        try {
          const order =
            orderBy?.name === "desc" ? desc(clients.name) : asc(clients.name);
          const [rows, counts] = await Promise.all([
            conn.select().from(clients).orderBy(order),
            conn
              .select({
                clientId: orderItems.clientId,
                total: count(orderItems.id),
              })
              .from(orderItems)
              .groupBy(orderItems.clientId),
          ]);
          const countMap = new Map<number, number>(
            counts.map((c) => [c.clientId, Number(c.total)])
          );
          return rows.map((c) => ({
            ...c,
            _count: { orders: countMap.get(c.id) ?? 0 },
          }));
        } catch (err) {
          wrapDbError("client.findMany", err);
        }
      },
      findFirst: async ({
        where,
      }: { where?: { phone?: string; id?: number } } = {}) => {
        try {
          const cond =
            where?.phone !== undefined
              ? eq(clients.phone, where.phone)
              : where?.id !== undefined
                ? eq(clients.id, where.id)
                : undefined;
          const query = conn.select().from(clients);
          const [row] = cond
            ? await query.where(cond).limit(1)
            : await query.limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("client.findFirst", err);
        }
      },
      findUnique: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .select()
            .from(clients)
            .where(eq(clients.id, where.id))
            .limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("client.findUnique", err);
        }
      },
      create: async ({
        data,
      }: {
        data: {
          name: string;
          phone: string;
          email?: string | null;
          address?: string | null;
          notes?: string | null;
        };
      }) => {
        try {
          const [row] = await conn
            .insert(clients)
            .values({
              name: data.name,
              phone: data.phone,
              email: data.email ?? null,
              address: data.address ?? null,
              notes: data.notes ?? null,
            })
            .returning();
          return row;
        } catch (err) {
          wrapDbError("client.create", err);
        }
      },
      delete: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .delete(clients)
            .where(eq(clients.id, where.id))
            .returning();
          if (!row) throw new Error("Cliente não encontrado.");
          return row;
        } catch (err) {
          wrapDbError("client.delete", err);
        }
      },
    },

    serviceItem: {
      findMany: async ({
        where,
        orderBy,
      }: {
        where?: { active?: boolean };
        orderBy?: { name?: OrderDir };
      } = {}) => {
        try {
          const order =
            orderBy?.name === "desc"
              ? desc(serviceItems.name)
              : asc(serviceItems.name);
          const query = conn.select().from(serviceItems);
          return where?.active !== undefined
            ? await query
                .where(eq(serviceItems.active, where.active))
                .orderBy(order)
            : await query.orderBy(order);
        } catch (err) {
          wrapDbError("serviceItem.findMany", err);
        }
      },
      findFirst: async ({
        where,
      }: { where?: { name?: string } } = {}) => {
        try {
          const query = conn.select().from(serviceItems);
          const [row] = where?.name
            ? await query.where(eq(serviceItems.name, where.name)).limit(1)
            : await query.limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("serviceItem.findFirst", err);
        }
      },
      findUnique: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .select()
            .from(serviceItems)
            .where(eq(serviceItems.id, where.id))
            .limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("serviceItem.findUnique", err);
        }
      },
      create: async ({
        data,
      }: {
        data: {
          name: string;
          description?: string | null;
          basePrice?: NumericInput;
          active?: boolean;
        };
      }) => {
        try {
          const [row] = await conn
            .insert(serviceItems)
            .values({
              name: data.name,
              description: data.description ?? null,
              basePrice: toRequiredNumeric(data.basePrice),
              active: data.active ?? true,
            })
            .returning();
          return row;
        } catch (err) {
          wrapDbError("serviceItem.create", err);
        }
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: number };
        data: {
          name?: string;
          description?: string | null;
          basePrice?: NumericInput;
          active?: boolean;
        };
      }) => {
        try {
          const [row] = await conn
            .update(serviceItems)
            .set({
              ...(data.name !== undefined ? { name: data.name } : {}),
              ...(data.description !== undefined
                ? { description: data.description }
                : {}),
              ...(data.basePrice !== undefined
                ? { basePrice: toRequiredNumeric(data.basePrice) }
                : {}),
              ...(data.active !== undefined ? { active: data.active } : {}),
            })
            .where(eq(serviceItems.id, where.id))
            .returning();
          if (!row) throw new Error("Serviço não encontrado.");
          return row;
        } catch (err) {
          wrapDbError("serviceItem.update", err);
        }
      },
      delete: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .delete(serviceItems)
            .where(eq(serviceItems.id, where.id))
            .returning();
          if (!row) throw new Error("Serviço não encontrado.");
          return row;
        } catch (err) {
          wrapDbError("serviceItem.delete", err);
        }
      },
    },

    equipment: {
      findMany: async ({
        orderBy,
      }: {
        orderBy?: { createdAt?: OrderDir };
        include?: Record<string, unknown>;
      } = {}) => {
        try {
          const order =
            orderBy?.createdAt === "asc"
              ? asc(equipment.createdAt)
              : desc(equipment.createdAt);
          const [rows, counts] = await Promise.all([
            conn
              .select({
                id: equipment.id,
                clientId: equipment.clientId,
                type: equipment.type,
                brand: equipment.brand,
                model: equipment.model,
                serial: equipment.serial,
                warrantyUntil: equipment.warrantyUntil,
                createdAt: equipment.createdAt,
                client: {
                  id: clients.id,
                  name: clients.name,
                  phone: clients.phone,
                  email: clients.email,
                  address: clients.address,
                  notes: clients.notes,
                  createdAt: clients.createdAt,
                },
              })
              .from(equipment)
              .innerJoin(clients, eq(equipment.clientId, clients.id))
              .orderBy(order),
            conn
              .select({
                equipmentId: orderItems.equipmentId,
                total: count(orderItems.id),
              })
              .from(orderItems)
              .where(isNotNull(orderItems.equipmentId))
              .groupBy(orderItems.equipmentId),
          ]);
          const countMap = new Map<number, number>(
            counts
              .filter((c): c is { equipmentId: number; total: number } => c.equipmentId !== null)
              .map((c) => [c.equipmentId, Number(c.total)])
          );
          return rows.map((e) => ({
            ...e,
            _count: { orders: countMap.get(e.id) ?? 0 },
          }));
        } catch (err) {
          wrapDbError("equipment.findMany", err);
        }
      },
      create: async ({
        data,
      }: {
        data: {
          clientId: number;
          type: string;
          brand?: string | null;
          model?: string | null;
          serial?: string | null;
          warrantyUntil?: Date | null;
        };
      }) => {
        try {
          const [row] = await conn
            .insert(equipment)
            .values({
              clientId: data.clientId,
              type: data.type,
              brand: data.brand ?? null,
              model: data.model ?? null,
              serial: data.serial ?? null,
              warrantyUntil: data.warrantyUntil ?? null,
            })
            .returning();
          return row;
        } catch (err) {
          wrapDbError("equipment.create", err);
        }
      },
      delete: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .delete(equipment)
            .where(eq(equipment.id, where.id))
            .returning();
          if (!row) throw new Error("Equipamento não encontrado.");
          return row;
        } catch (err) {
          wrapDbError("equipment.delete", err);
        }
      },
    },

    part: {
      findMany: async ({
        where,
        orderBy,
      }: {
        where?: { active?: boolean };
        orderBy?: { name?: OrderDir };
        select?: Record<string, unknown>;
      } = {}) => {
        try {
          const order =
            orderBy?.name === "desc" ? desc(parts.name) : asc(parts.name);
          const query = conn.select().from(parts);
          return where?.active !== undefined
            ? await query.where(eq(parts.active, where.active)).orderBy(order)
            : await query.orderBy(order);
        } catch (err) {
          wrapDbError("part.findMany", err);
        }
      },
      findUnique: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .select()
            .from(parts)
            .where(eq(parts.id, where.id))
            .limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("part.findUnique", err);
        }
      },
      create: async ({
        data,
      }: {
        data: {
          name: string;
          category?: string | null;
          stock?: number;
          minStock?: number;
          costPrice?: NumericInput;
          salePrice?: NumericInput;
          active?: boolean;
        };
      }) => {
        try {
          const [row] = await conn
            .insert(parts)
            .values({
              name: data.name,
              category: data.category ?? null,
              stock: data.stock ?? 0,
              minStock: data.minStock ?? 0,
              costPrice: toRequiredNumeric(data.costPrice),
              salePrice: toRequiredNumeric(data.salePrice),
              active: data.active ?? true,
            })
            .returning();
          return row;
        } catch (err) {
          wrapDbError("part.create", err);
        }
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: number };
        data: {
          stock?: number | { increment?: number; decrement?: number };
          name?: string;
          category?: string | null;
          minStock?: number;
          costPrice?: NumericInput;
          salePrice?: NumericInput;
          active?: boolean;
        };
      }) => {
        try {
          const setData: Record<string, unknown> = {};
          if (data.name !== undefined) setData.name = data.name;
          if (data.category !== undefined) setData.category = data.category;
          if (data.minStock !== undefined) setData.minStock = data.minStock;
          if (data.costPrice !== undefined)
            setData.costPrice = toRequiredNumeric(data.costPrice);
          if (data.salePrice !== undefined)
            setData.salePrice = toRequiredNumeric(data.salePrice);
          if (data.active !== undefined) setData.active = data.active;
          if (typeof data.stock === "number") {
            setData.stock = data.stock;
          } else if (data.stock && typeof data.stock === "object") {
            if (typeof data.stock.increment === "number") {
              setData.stock = sql`${parts.stock} + ${data.stock.increment}`;
            } else if (typeof data.stock.decrement === "number") {
              setData.stock = sql`${parts.stock} - ${data.stock.decrement}`;
            }
          }

          const [row] = await conn
            .update(parts)
            .set(setData)
            .where(eq(parts.id, where.id))
            .returning();
          if (!row) throw new Error("Peça não encontrada.");
          return row;
        } catch (err) {
          wrapDbError("part.update", err);
        }
      },
      delete: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .delete(parts)
            .where(eq(parts.id, where.id))
            .returning();
          if (!row) throw new Error("Peça não encontrada.");
          return row;
        } catch (err) {
          wrapDbError("part.delete", err);
        }
      },
    },

    orderPart: {
      count: async ({
        where,
      }: { where?: { partId?: number; orderId?: number } } = {}) => {
        try {
          const conds: SQL[] = [];
          if (where?.partId !== undefined)
            conds.push(eq(orderParts.partId, where.partId));
          if (where?.orderId !== undefined)
            conds.push(eq(orderParts.orderId, where.orderId));
          const query = conn
            .select({ total: count(orderParts.id) })
            .from(orderParts);
          const [row] =
            conds.length > 0 ? await query.where(and(...conds)) : await query;
          return Number(row?.total ?? 0);
        } catch (err) {
          wrapDbError("orderPart.count", err);
        }
      },
      findUnique: async ({
        where,
      }: {
        where: {
          id?: number;
          orderId_partId?: { orderId: number; partId: number };
        };
        include?: Record<string, unknown>;
      }) => {
        try {
          const cond = where.orderId_partId
            ? and(
                eq(orderParts.orderId, where.orderId_partId.orderId),
                eq(orderParts.partId, where.orderId_partId.partId)
              )
            : eq(orderParts.id, where.id ?? -1);
          const [row] = await conn
            .select()
            .from(orderParts)
            .where(cond)
            .limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("orderPart.findUnique", err);
        }
      },
      create: async ({
        data,
      }: {
        data: {
          orderId: number;
          partId: number;
          quantity: number;
          unitPrice: NumericInput;
        };
      }) => {
        try {
          const [row] = await conn
            .insert(orderParts)
            .values({
              orderId: data.orderId,
              partId: data.partId,
              quantity: data.quantity,
              unitPrice: toRequiredNumeric(data.unitPrice),
            })
            .returning();
          return row;
        } catch (err) {
          wrapDbError("orderPart.create", err);
        }
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: number };
        data: { quantity?: number; unitPrice?: NumericInput };
      }) => {
        try {
          const [row] = await conn
            .update(orderParts)
            .set({
              ...(data.quantity !== undefined
                ? { quantity: data.quantity }
                : {}),
              ...(data.unitPrice !== undefined
                ? { unitPrice: toRequiredNumeric(data.unitPrice) }
                : {}),
            })
            .where(eq(orderParts.id, where.id))
            .returning();
          if (!row) throw new Error("Item de peça não encontrado.");
          return row;
        } catch (err) {
          wrapDbError("orderPart.update", err);
        }
      },
      delete: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .delete(orderParts)
            .where(eq(orderParts.id, where.id))
            .returning();
          if (!row) throw new Error("Item de peça não encontrado.");
          return row;
        } catch (err) {
          wrapDbError("orderPart.delete", err);
        }
      },
    },

    orderItem: {
      count: async ({ where }: { where?: Record<string, unknown> } = {}) => {
        try {
          const cond = buildOrderConditions(where);
          const query = conn
            .select({ total: count(orderItems.id) })
            .from(orderItems);
          const [row] = cond ? await query.where(cond) : await query;
          return Number(row?.total ?? 0);
        } catch (err) {
          wrapDbError("orderItem.count", err);
        }
      },
      aggregate: async ({
        where,
      }: {
        _sum?: Record<string, boolean>;
        where?: Record<string, unknown>;
      } = {}) => {
        try {
          const cond = buildOrderConditions(where);
          const query = conn
            .select({ total: sum(orderItems.finalCost) })
            .from(orderItems);
          const [row] = cond ? await query.where(cond) : await query;
          return {
            _sum: {
              finalCost: row?.total ?? null,
            },
          };
        } catch (err) {
          wrapDbError("orderItem.aggregate", err);
        }
      },
      findMany: async ({
        where,
        orderBy,
        take,
      }: {
        where?: Record<string, unknown>;
        orderBy?: { createdAt?: OrderDir; id?: OrderDir };
        take?: number;
        include?: Record<string, unknown>;
      } = {}) => {
        try {
          const cond = buildOrderConditions(where);
          const order =
            orderBy?.id === "desc"
              ? desc(orderItems.id)
              : orderBy?.id === "asc"
                ? asc(orderItems.id)
                : orderBy?.createdAt === "asc"
                  ? asc(orderItems.createdAt)
                  : desc(orderItems.createdAt);

          const baseQuery = conn
            .select({
              id: orderItems.id,
              code: orderItems.code,
              clientId: orderItems.clientId,
              serviceItemId: orderItems.serviceItemId,
              equipmentId: orderItems.equipmentId,
              userId: orderItems.userId,
              device: orderItems.device,
              brand: orderItems.brand,
              model: orderItems.model,
              serial: orderItems.serial,
              issue: orderItems.issue,
              status: orderItems.status,
              priority: orderItems.priority,
              estimatedCost: orderItems.estimatedCost,
              finalCost: orderItems.finalCost,
              expectedDate: orderItems.expectedDate,
              deliveredAt: orderItems.deliveredAt,
              entryDate: orderItems.entryDate,
              exitDate: orderItems.exitDate,
              internalNotes: orderItems.internalNotes,
              diagnosis: orderItems.diagnosis,
              cause: orderItems.cause,
              solution: orderItems.solution,
              warrantyUntil: orderItems.warrantyUntil,
              paymentStatus: orderItems.paymentStatus,
              paymentMethod: orderItems.paymentMethod,
              paidAt: orderItems.paidAt,
              createdAt: orderItems.createdAt,
              updatedAt: orderItems.updatedAt,
              client: {
                id: clients.id,
                name: clients.name,
                phone: clients.phone,
                email: clients.email,
                address: clients.address,
                notes: clients.notes,
                createdAt: clients.createdAt,
              },
              serviceItem: {
                id: serviceItems.id,
                name: serviceItems.name,
                description: serviceItems.description,
                basePrice: serviceItems.basePrice,
                active: serviceItems.active,
                createdAt: serviceItems.createdAt,
              },
            })
            .from(orderItems)
            .innerJoin(clients, eq(orderItems.clientId, clients.id))
            .leftJoin(
              serviceItems,
              eq(orderItems.serviceItemId, serviceItems.id)
            );

          const filtered = cond ? baseQuery.where(cond) : baseQuery;
          const ordered = filtered.orderBy(order);
          const rows =
            typeof take === "number"
              ? await ordered.limit(take)
              : await ordered;

          return rows.map((r) => ({
            ...r,
            serviceItem: r.serviceItem?.id ? r.serviceItem : null,
          }));
        } catch (err) {
          wrapDbError("orderItem.findMany", err);
        }
      },
      findFirst: async ({
        orderBy,
      }: {
        where?: Record<string, unknown>;
        orderBy?: { id?: OrderDir; createdAt?: OrderDir };
        select?: Record<string, unknown>;
      } = {}) => {
        try {
          const order =
            orderBy?.id === "desc"
              ? desc(orderItems.id)
              : orderBy?.createdAt === "desc"
                ? desc(orderItems.createdAt)
                : asc(orderItems.id);
          const [row] = await conn
            .select()
            .from(orderItems)
            .orderBy(order)
            .limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("orderItem.findFirst", err);
        }
      },
      findUnique: async ({
        where,
        include,
      }: {
        where: { id: number };
        include?: Record<string, unknown>;
      }) => {
        try {
          const [row] = await conn
            .select({
              id: orderItems.id,
              code: orderItems.code,
              clientId: orderItems.clientId,
              serviceItemId: orderItems.serviceItemId,
              equipmentId: orderItems.equipmentId,
              userId: orderItems.userId,
              device: orderItems.device,
              brand: orderItems.brand,
              model: orderItems.model,
              serial: orderItems.serial,
              issue: orderItems.issue,
              status: orderItems.status,
              priority: orderItems.priority,
              estimatedCost: orderItems.estimatedCost,
              finalCost: orderItems.finalCost,
              expectedDate: orderItems.expectedDate,
              deliveredAt: orderItems.deliveredAt,
              entryDate: orderItems.entryDate,
              exitDate: orderItems.exitDate,
              internalNotes: orderItems.internalNotes,
              diagnosis: orderItems.diagnosis,
              cause: orderItems.cause,
              solution: orderItems.solution,
              warrantyUntil: orderItems.warrantyUntil,
              paymentStatus: orderItems.paymentStatus,
              paymentMethod: orderItems.paymentMethod,
              paidAt: orderItems.paidAt,
              createdAt: orderItems.createdAt,
              updatedAt: orderItems.updatedAt,
              client: {
                id: clients.id,
                name: clients.name,
                phone: clients.phone,
                email: clients.email,
                address: clients.address,
                notes: clients.notes,
                createdAt: clients.createdAt,
              },
              serviceItem: {
                id: serviceItems.id,
                name: serviceItems.name,
                description: serviceItems.description,
                basePrice: serviceItems.basePrice,
                active: serviceItems.active,
                createdAt: serviceItems.createdAt,
              },
            })
            .from(orderItems)
            .innerJoin(clients, eq(orderItems.clientId, clients.id))
            .leftJoin(
              serviceItems,
              eq(orderItems.serviceItemId, serviceItems.id)
            )
            .where(eq(orderItems.id, where.id))
            .limit(1);

          if (!row) return null;

          const usedParts = include?.orderParts
            ? await conn
                .select({
                  id: orderParts.id,
                  orderId: orderParts.orderId,
                  partId: orderParts.partId,
                  quantity: orderParts.quantity,
                  unitPrice: orderParts.unitPrice,
                  createdAt: orderParts.createdAt,
                  part: {
                    id: parts.id,
                    name: parts.name,
                    category: parts.category,
                    stock: parts.stock,
                    minStock: parts.minStock,
                    costPrice: parts.costPrice,
                    salePrice: parts.salePrice,
                    active: parts.active,
                    createdAt: parts.createdAt,
                  },
                })
                .from(orderParts)
                .innerJoin(parts, eq(orderParts.partId, parts.id))
                .where(eq(orderParts.orderId, where.id))
                .orderBy(asc(orderParts.createdAt))
            : [];

          return {
            ...row,
            serviceItem: row.serviceItem?.id ? row.serviceItem : null,
            orderParts: usedParts,
          };
        } catch (err) {
          wrapDbError("orderItem.findUnique", err);
        }
      },
      create: async ({
        data,
      }: {
        data: {
          code: string;
          clientId: number;
          userId?: number | null;
          serviceItemId?: number | null;
          equipmentId?: number | null;
          device: string;
          brand?: string | null;
          model?: string | null;
          serial?: string | null;
          issue: string;
          status?: string;
          priority?: string;
          estimatedCost?: NumericInput;
          finalCost?: NumericInput;
          expectedDate?: Date | null;
          entryDate?: Date | null;
          exitDate?: Date | null;
          internalNotes?: string | null;
        };
      }) => {
        try {
          const [row] = await conn
            .insert(orderItems)
            .values({
              code: data.code,
              clientId: data.clientId,
              userId: data.userId ?? null,
              serviceItemId: data.serviceItemId ?? null,
              equipmentId: data.equipmentId ?? null,
              device: data.device,
              brand: data.brand ?? null,
              model: data.model ?? null,
              serial: data.serial ?? null,
              issue: data.issue,
              status: data.status ?? "ABERTA",
              priority: data.priority ?? "NORMAL",
              estimatedCost: toNumeric(data.estimatedCost),
              finalCost: toNumeric(data.finalCost),
              expectedDate: data.expectedDate ?? null,
              entryDate: data.entryDate ?? null,
              exitDate: data.exitDate ?? null,
              internalNotes: data.internalNotes ?? null,
            })
            .returning();
          return row;
        } catch (err) {
          wrapDbError("orderItem.create", err);
        }
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: number };
        data: {
          status?: string;
          deliveredAt?: Date | null;
          exitDate?: Date | null;
          internalNotes?: string | null;
          device?: string;
          brand?: string | null;
          model?: string | null;
          serial?: string | null;
          issue?: string;
          diagnosis?: string | null;
          cause?: string | null;
          solution?: string | null;
          finalCost?: NumericInput;
          expectedDate?: Date | null;
          warrantyUntil?: Date | null;
          priority?: string;
          paymentStatus?: string;
          paymentMethod?: string | null;
          paidAt?: Date | null;
        };
      }) => {
        try {
          const setData: Record<string, unknown> = { updatedAt: new Date() };
          if (data.status !== undefined) setData.status = data.status;
          if (data.deliveredAt !== undefined)
            setData.deliveredAt = data.deliveredAt;
          if (data.exitDate !== undefined) setData.exitDate = data.exitDate;
          if (data.internalNotes !== undefined)
            setData.internalNotes = data.internalNotes;
          if (data.device !== undefined) setData.device = data.device;
          if (data.brand !== undefined) setData.brand = data.brand;
          if (data.model !== undefined) setData.model = data.model;
          if (data.serial !== undefined) setData.serial = data.serial;
          if (data.issue !== undefined) setData.issue = data.issue;
          if (data.diagnosis !== undefined) setData.diagnosis = data.diagnosis;
          if (data.cause !== undefined) setData.cause = data.cause;
          if (data.solution !== undefined) setData.solution = data.solution;
          if (data.finalCost !== undefined)
            setData.finalCost = toNumeric(data.finalCost);
          if (data.expectedDate !== undefined)
            setData.expectedDate = data.expectedDate;
          if (data.warrantyUntil !== undefined)
            setData.warrantyUntil = data.warrantyUntil;
          if (data.priority !== undefined) setData.priority = data.priority;
          if (data.paymentStatus !== undefined)
            setData.paymentStatus = data.paymentStatus;
          if (data.paymentMethod !== undefined)
            setData.paymentMethod = data.paymentMethod;
          if (data.paidAt !== undefined) setData.paidAt = data.paidAt;

          const [row] = await conn
            .update(orderItems)
            .set(setData)
            .where(eq(orderItems.id, where.id))
            .returning();
          if (!row) throw new Error("Ordem não encontrada.");
          return row;
        } catch (err) {
          wrapDbError("orderItem.update", err);
        }
      },
      delete: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .delete(orderItems)
            .where(eq(orderItems.id, where.id))
            .returning();
          if (!row) throw new Error("Ordem não encontrada.");
          return row;
        } catch (err) {
          wrapDbError("orderItem.delete", err);
        }
      },
    },

    transaction: {
      aggregate: async ({
        where,
      }: {
        _sum?: Record<string, boolean>;
        where?: { type?: string };
      } = {}) => {
        try {
          const query = conn
            .select({ total: sum(transactions.amount) })
            .from(transactions);
          const [row] = where?.type
            ? await query.where(eq(transactions.type, where.type))
            : await query;
          return {
            _sum: {
              amount: row?.total ?? null,
            },
          };
        } catch (err) {
          wrapDbError("transaction.aggregate", err);
        }
      },
      findMany: async ({
        where,
        take,
      }: {
        where?: { date?: { gte?: Date; lt?: Date } };
        orderBy?: unknown;
        take?: number;
        include?: Record<string, unknown>;
      } = {}) => {
        try {
          const conds: SQL[] = [];
          if (where?.date?.gte)
            conds.push(gte(transactions.date, where.date.gte));
          if (where?.date?.lt) conds.push(lt(transactions.date, where.date.lt));

          const baseQuery = conn
            .select({
              id: transactions.id,
              type: transactions.type,
              category: transactions.category,
              description: transactions.description,
              amount: transactions.amount,
              date: transactions.date,
              method: transactions.method,
              orderId: transactions.orderId,
              userId: transactions.userId,
              createdAt: transactions.createdAt,
            })
            .from(transactions);

          const filtered =
            conds.length > 0 ? baseQuery.where(and(...conds)) : baseQuery;
          const ordered = filtered.orderBy(
            desc(transactions.date),
            desc(transactions.createdAt)
          );
          const rows =
            typeof take === "number"
              ? await ordered.limit(take)
              : await ordered;

          const orderIds = Array.from(
            new Set(
              rows
                .map((r) => r.orderId)
                .filter((id): id is number => id !== null)
            )
          );
          const relatedOrders =
            orderIds.length > 0
              ? await conn
                  .select()
                  .from(orderItems)
                  .where(inArray(orderItems.id, orderIds))
              : [];
          const orderMap = new Map(relatedOrders.map((o) => [o.id, o]));

          return rows.map((t) => ({
            ...t,
            order: t.orderId ? (orderMap.get(t.orderId) ?? null) : null,
          }));
        } catch (err) {
          wrapDbError("transaction.findMany", err);
        }
      },
      findUnique: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .select()
            .from(transactions)
            .where(eq(transactions.id, where.id))
            .limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("transaction.findUnique", err);
        }
      },
      create: async ({
        data,
      }: {
        data: {
          type: string;
          category: string;
          description: string;
          amount: NumericInput;
          date?: Date;
          method?: string | null;
          orderId?: number | null;
          userId?: number | null;
        };
      }) => {
        try {
          const [row] = await conn
            .insert(transactions)
            .values({
              type: data.type,
              category: data.category,
              description: data.description,
              amount: toRequiredNumeric(data.amount),
              date: data.date ?? new Date(),
              method: data.method ?? null,
              orderId: data.orderId ?? null,
              userId: data.userId ?? null,
            })
            .returning();
          return row;
        } catch (err) {
          wrapDbError("transaction.create", err);
        }
      },
      delete: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .delete(transactions)
            .where(eq(transactions.id, where.id))
            .returning();
          if (!row) throw new Error("Lançamento não encontrado.");
          return row;
        } catch (err) {
          wrapDbError("transaction.delete", err);
        }
      },
    },

    settings: {
      findUnique: async ({ where }: { where: { id: number } }) => {
        try {
          const [row] = await conn
            .select()
            .from(settings)
            .where(eq(settings.id, where.id))
            .limit(1);
          return row ?? null;
        } catch (err) {
          wrapDbError("settings.findUnique", err);
        }
      },
      upsert: async ({
        create,
        update,
      }: {
        where: { id: number };
        create: {
          id: number;
          name: string;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
        };
        update: {
          name?: string;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
        };
      }) => {
        try {
          const [row] = await conn
            .insert(settings)
            .values({
              id: create.id,
              name: create.name,
              phone: create.phone ?? null,
              email: create.email ?? null,
              address: create.address ?? null,
              updatedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: settings.id,
              set: {
                ...(update.name !== undefined ? { name: update.name } : {}),
                ...(update.phone !== undefined ? { phone: update.phone } : {}),
                ...(update.email !== undefined ? { email: update.email } : {}),
                ...(update.address !== undefined
                  ? { address: update.address }
                  : {}),
                updatedAt: new Date(),
              },
            })
            .returning();
          return row;
        } catch (err) {
          wrapDbError("settings.upsert", err);
        }
      },
    },
  };
}

const baseModels = buildModels(db);

export const prisma = {
  ...baseModels,
  $transaction: async <T>(
    fn: (tx: ReturnType<typeof buildModels>) => Promise<T>
  ): Promise<T> => {
    try {
      return await db.transaction(async (tx) => fn(buildModels(tx)));
    } catch (err) {
      wrapDbError("$transaction", err);
    }
  },
  $disconnect: async () => {},
};