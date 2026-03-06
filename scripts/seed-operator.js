/**
 * One-time script to create an operator with a hashed PIN.
 * Run: node scripts/seed-operator.js
 * Requires: npm install bcryptjs
 */
const bcrypt = require("bcryptjs");

const pin = process.env.PIN || "1234";
const name = process.env.NAME || "Operator";

bcrypt.hash(pin, 10).then((hash) => {
  console.log("-- Insert this operator in Supabase SQL Editor:\n");
  console.log(
    `insert into public.operators (pin_hash, name) values ('${hash}', '${name}');`
  );
  console.log("\n-- Then set POS_COOKIE_SECRET and run the app.");
});
