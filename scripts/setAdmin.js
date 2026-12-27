/**
 * Skripta za postavljanje admin privilegija korisniku.
 * 
 * KORACI:
 * 1. Idi na Firebase Console → Project Settings → Service Accounts
 * 2. Klikni "Generate new private key" — preuzmi JSON fajl
 * 3. Sačuvaj JSON fajl kao `service-account.json` u ovom folderu (NIKAD ga ne commit-uj!)
 * 4. Pokreni: node scripts/setAdmin.js <USER_UID>
 * 
 * VAŽNO: service-account.json je u .gitignore. Nikada ga ne šalji na GitHub!
 */

const admin = require('firebase-admin');
const path = require('path');

const serviceAccount = require(path.join(__dirname, 'service-account.json'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

async function setAdmin(uid) {
  try {
    // Postavi custom claim
    await admin.auth().setCustomUserClaims(uid, { role: 'admin' });
    console.log(`✅ Admin custom claim postavljen za korisnika: ${uid}`);

    // Ažuriraj Firestore user dokument
    await admin.firestore().collection('users').doc(uid).update({
      role: 'admin',
      updatedAt: new Date().toISOString(),
    });
    console.log(`✅ Firestore user dokument ažuriran (role: admin)`);
    console.log('');
    console.log('⚠️  Korisnik mora da se odjavi i ponovo prijavi da bi admin privilegije stupile na snagu.');
    console.log('   (Custom claims se osvežavaju pri svakom novom loginu / ID token refresh-u)');
  } catch (error) {
    console.error('❌ Greška:', error.message);
  }
}

async function removeAdmin(uid) {
  try {
    await admin.auth().setCustomUserClaims(uid, { role: 'user' });
    console.log(`✅ Admin privilegije uklonjene za: ${uid}`);

    await admin.firestore().collection('users').doc(uid).update({
      role: 'user',
      updatedAt: new Date().toISOString(),
    });
    console.log(`✅ Firestore user dokument ažuriran (role: user)`);
  } catch (error) {
    console.error('❌ Greška:', error.message);
  }
}

const command = process.argv[2];
const uid = process.argv[3];

if (!command || !uid) {
  console.log('Upotreba:');
  console.log('  Postavi admina:  node scripts/setAdmin.js set <USER_UID>');
  console.log('  Ukloni admina:   node scripts/setAdmin.js remove <USER_UID>');
  process.exit(1);
}

if (command === 'set') {
  setAdmin(uid).then(() => process.exit(0));
} else if (command === 'remove') {
  removeAdmin(uid).then(() => process.exit(0));
} else {
  console.log('Nepoznata komanda:', command);
  process.exit(1);
}
