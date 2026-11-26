import { products } from "../frontend/src/data/products.js";

const apiBase = (process.env.SHOPSTACK_API_URL || "http://127.0.0.1:8080").replace(/\/$/, "");
const adminEmail = process.env.SHOPSTACK_ADMIN_EMAIL;
const adminPassword = process.env.SHOPSTACK_ADMIN_PASSWORD;
const vendors = [
  { email: process.env.SHOPSTACK_VENDOR_ONE_EMAIL, password: process.env.SHOPSTACK_VENDOR_ONE_PASSWORD },
  { email: process.env.SHOPSTACK_VENDOR_TWO_EMAIL, password: process.env.SHOPSTACK_VENDOR_TWO_PASSWORD },
];

if (!adminEmail || !adminPassword || vendors.some((vendor) => !vendor.email || !vendor.password)) {
  throw new Error("Set SHOPSTACK_ADMIN_EMAIL/PASSWORD and both SHOPSTACK_VENDOR_ONE/TWO_EMAIL/PASSWORD values.");
}

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`${options.method || "GET"} ${path} failed (${response.status}): ${body}`);
  return body ? JSON.parse(body) : null;
}

async function login(email, password) {
  const response = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!response?.token) throw new Error(`Login did not return a token for ${email}`);
  return response.token;
}

const [adminToken, vendorOneToken, vendorTwoToken] = await Promise.all([
  login(adminEmail, adminPassword),
  login(vendors[0].email, vendors[0].password),
  login(vendors[1].email, vendors[1].password),
]);

const admin = { token: adminToken };
const currentCategories = await request("/api/categories");
const categoryMap = new Map();
function collectCategories(items = []) {
  for (const category of items ?? []) {
    categoryMap.set(category.name.trim().toLocaleLowerCase(), category.categoryId);
    collectCategories(category.subCategories);
  }
}
collectCategories(currentCategories);

function slugify(value) {
  return value.toLocaleLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

for (const name of new Set(products.map((product) => product.category))) {
  const key = name.trim().toLocaleLowerCase();
  if (categoryMap.has(key)) continue;
  const category = await request("/api/admin/categories", {
    ...admin,
    method: "POST",
    body: JSON.stringify({ name, slug: slugify(name) }),
  });
  categoryMap.set(key, category.categoryId);
}

const currentProducts = await request("/api/admin/products", admin);
const existingByName = new Map(currentProducts.map((product) => [product.name.trim().toLocaleLowerCase(), product]));
let imported = 0;
let skipped = 0;
const vendorCounts = [0, 0];

async function approve(productId) {
  await request(`/api/admin/products/${productId}/status`, {
    token: adminToken,
    method: "PATCH",
    body: JSON.stringify({ status: "APPROVED", notes: "Imported from the reference storefront catalog." }),
  });
}

// Insert in reverse so the storefront's newest-first catalog keeps the reference order.
for (let index = products.length - 1; index >= 0; index -= 1) {
  const source = products[index];
  const key = source.name.trim().toLocaleLowerCase();
  const existing = existingByName.get(key);
  if (existing) {
    if (existing.status !== "APPROVED") await approve(existing.productId);
    skipped += 1;
    continue;
  }

  const vendorIndex = index < Math.ceil(products.length / 2) ? 0 : 1;
  const token = vendorIndex === 0 ? vendorOneToken : vendorTwoToken;
  const created = await request("/api/vendor/products", {
    token,
    method: "POST",
    body: JSON.stringify({
      name: source.name,
      description: source.description,
      categoryId: categoryMap.get(source.category.trim().toLocaleLowerCase()),
      imageUrls: source.image ? [source.image] : [],
      variants: [{
        sku: `REF-${source.id.toUpperCase()}`,
        variantName: "Standard",
        price: Number(source.price),
        initialStock: 25,
      }],
    }),
  });

  await approve(created.productId);
  existingByName.set(key, created);
  imported += 1;
  vendorCounts[vendorIndex] += 1;
  console.log(`Imported ${source.name}`);
}

console.log(`Catalog import complete: ${imported} added, ${skipped} already present.`);
console.log(`${vendors[0].email}: ${vendorCounts[0]} products; ${vendors[1].email}: ${vendorCounts[1]} products.`);
