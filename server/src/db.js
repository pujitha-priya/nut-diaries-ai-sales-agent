import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, '../data');
fs.mkdirSync(dataDir, { recursive: true });
export const db = new Database(path.join(dataDir, 'nutdiaries.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT, price REAL NOT NULL, unit TEXT DEFAULT '250g', description TEXT, benefits TEXT, stock INTEGER DEFAULT 50, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, name TEXT, email TEXT, phone TEXT, source TEXT DEFAULT 'website', budget REAL, goal TEXT, dietary TEXT, consent INTEGER DEFAULT 0, preferred_channel TEXT DEFAULT 'email', status TEXT DEFAULT 'new', score INTEGER DEFAULT 0, qualification TEXT DEFAULT 'unqualified', opted_out INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS conversations (id TEXT PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES leads(id), title TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL REFERENCES conversations(id), role TEXT NOT NULL, content TEXT NOT NULL, intent TEXT, latency_ms INTEGER DEFAULT 0, model TEXT DEFAULT 'rules', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES leads(id), product_id TEXT NOT NULL REFERENCES products(id), quantity INTEGER DEFAULT 1, amount REAL NOT NULL, status TEXT DEFAULT 'placed', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS followups (id TEXT PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES leads(id), due_at TEXT NOT NULL, channel TEXT DEFAULT 'email', message TEXT, status TEXT DEFAULT 'scheduled', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, type TEXT NOT NULL, lead_id TEXT, metadata TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, report_date TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);
const count = db.prepare('SELECT COUNT(*) n FROM products').get().n;
if (!count) {
  const insert = db.prepare('INSERT INTO products (id,name,category,price,unit,description,benefits,stock) VALUES (?,?,?,?,?,?,?,?)');
  const products = [
    ['chia-250','Premium Chia Seeds','Seeds',179,'250g','Cleaned chia seeds with a mild taste. Easy to add to breakfast bowls, smoothies and drinks.','Fibre; plant-based omega-3 ALA; versatile everyday use',80],
    ['flax-250','Premium Flax Seeds','Seeds',149,'250g','Whole flax seeds for smoothies, cereal and home cooking.','Fibre; plant-based ALA; versatile pantry staple',70],
    ['almond-250','California Almonds','Dry Fruits',329,'250g','Crunchy whole almonds selected for everyday snacking and recipes.','Source of vitamin E; protein; fibre',55],
    ['cashew-250','Whole Cashews','Dry Fruits',349,'250g','Creamy whole cashews for snacking, desserts and cooking.','Source of copper; magnesium; plant-based protein',45],
    ['trailmix-250','Daily Energy Trail Mix','Trail Mix',299,'250g','A balanced mix of nuts, seeds and dried fruit for convenient snacking.','Variety of textures; convenient snack option',60],
    ['walnut-250','Premium Walnuts','Dry Fruits',379,'250g','Carefully packed walnut kernels for breakfast and baking.','Plant-based omega-3 ALA; fibre',40]
  ];
  const tx = db.transaction(rows => rows.forEach(row => insert.run(...row)));
  tx(products);
}
