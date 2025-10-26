import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "./schema-sqlite";

export const sqlite = new Database("./demo.db");
export const db = drizzle(sqlite, { schema });

export type Database = typeof db;
