/**
 * Seed iniziale: crea il salone, l'utente owner e i tipi dipendente di default.
 * Idempotente: riesegue senza duplicare.
 *
 * Uso: npm run seed (legge .env / variabili SEED_*)
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('MONGODB_URI non definita.');
  process.exit(1);
}

const SALON_NAME = process.env.SEED_SALON_NAME || 'BeautyLine';
const OWNER_EMAIL = (process.env.SEED_OWNER_EMAIL || 'owner@example.local').toLowerCase();
const OWNER_PASSWORD = process.env.SEED_OWNER_PASSWORD || 'Password123!';
const DEFAULT_EMPLOYEE_TYPES = ['Operatrice', 'Onicotecnica'];

async function main() {
  await mongoose.connect(MONGODB_URI!);
  const db = mongoose.connection.db!;

  let salon = await db.collection('salons').findOne({ name: SALON_NAME });
  if (!salon) {
    const now = new Date();
    const res = await db.collection('salons').insertOne({
      name: SALON_NAME,
      openingMinutes: 8 * 60,
      closingMinutes: 20 * 60,
      createdAt: now,
      updatedAt: now,
    });
    salon = await db.collection('salons').findOne({ _id: res.insertedId });
    console.log(`Creato salone "${SALON_NAME}" (${res.insertedId})`);
  } else {
    console.log(`Salone "${SALON_NAME}" gia' presente (${salon._id})`);
  }

  const existingOwner = await db.collection('staffusers').findOne({ email: OWNER_EMAIL });
  if (!existingOwner) {
    const now = new Date();
    await db.collection('staffusers').insertOne({
      salonId: salon!._id,
      email: OWNER_EMAIL,
      passwordHash: await bcrypt.hash(OWNER_PASSWORD, 12),
      name: 'Titolare',
      role: 'owner',
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });
    console.log(`Creato utente owner ${OWNER_EMAIL}`);
  } else {
    console.log(`Utente ${OWNER_EMAIL} gia' presente`);
  }

  for (const name of DEFAULT_EMPLOYEE_TYPES) {
    const existing = await db.collection('employeetypes').findOne({ salonId: salon!._id, name, deletedAt: null });
    if (!existing) {
      const now = new Date();
      await db.collection('employeetypes').insertOne({
        salonId: salon!._id,
        name,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      });
      console.log(`Creato tipo dipendente "${name}"`);
    }
  }

  await mongoose.disconnect();
  console.log('Seed completato.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
