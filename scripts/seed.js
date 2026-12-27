/**
 * Seed skripta za postavljanje demo podataka u Firestore.
 * 
 * Pokretanje:
 * 1. Postavi service-account.json u scripts/ folder
 * 2. Pokreni: node scripts/seed.js
 */

const admin = require('firebase-admin');
const path = require('path');

const serviceAccount = require(path.join(__dirname, 'service-account.json'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

const DEMO_ACTIVITIES = [
  {
    title: 'Lov na šifru',
    shortDescription: 'Timovi tragaju za skrivenim porukama i dešifruju ih koristeći različite metode kriptografije.',
    description: 'Podelite izviđače u timove od 3-5 članova. Svaki tim dobija prvu šifrovanu poruku koja ih vodi do sledeće lokacije. Na svakoj lokaciji čeka ih novi tip šifre (Cezarova, mrežna, brojčana, itd.). Pobednik je tim koji prvi dešifruje sve poruke i stigne do cilja.',
    instructions: '1. Pripremite 5-6 lokacija sa šifrovanim porukama\n2. Podelite izviđače u timove\n3. Dajte prvu poruku svakom timu\n4. Pratite napredak timova\n5. Proglasite pobednika',
    ageMin: 10,
    ageMax: 18,
    recommendedParticipantsMin: 6,
    recommendedParticipantsMax: 30,
    durationMinutes: 45,
    locationType: 'both',
    category: 'logical',
    tags: ['kriptografija', 'šifre', 'timski rad', 'logika'],
    outcomes: ['Razumevanje osnovnih tipova šifri', 'Timski rad', 'Logičko razmišljanje'],
    preparationLevel: 'moderate',
    estimatedCost: 200,
    safetyNotes: 'Vodite računa o granicama prostora za igru. Ako se igra napolju, obeležite jasne granice.',
    materials: [
      { name: 'Papir', quantity: 30, unit: 'listova' },
      { name: 'Olovke', quantity: 10, unit: 'kom' },
      { name: 'Štampane šifre', quantity: 20, unit: 'kom' },
    ],
    visibility: 'PUBLIC',
    status: 'PUBLISHED',
  },
  {
    title: 'Asocijacije',
    shortDescription: 'Klasična igra asocijacija gde timovi pogađaju pojmove na osnovu niza povezanih reči.',
    description: 'Igra se sastoji od nekoliko kolona sa po 4 pojma. Svaka kolona ima rešenje (konačni pojam). Timovi otvaraju polja jedno po jedno i pokušavaju da pogode rešenje. Što ranije pogode, više poena dobijaju.',
    instructions: '1. Napravite tablu sa 4-6 kolona\n2. Svaka kolona ima 4 polja plus rešenje\n3. Timovi naizmenično otvaraju polja\n4. Nakon svakog otvorenog polja mogu da pogađaju\n5. Tačno rešenje iz prvog polja = 4 poena, iz drugog = 3, itd.',
    ageMin: 10,
    ageMax: 18,
    recommendedParticipantsMin: 4,
    recommendedParticipantsMax: 30,
    durationMinutes: 30,
    locationType: 'indoor',
    category: 'logical',
    tags: ['asocijacije', 'mozgalice', 'timovi'],
    outcomes: ['Povezivanje pojmova', 'Apstraktno razmišljanje'],
    preparationLevel: 'minimal',
    estimatedCost: 100,
    safetyNotes: '',
    materials: [
      { name: 'Veliki papir/tabla', quantity: 1, unit: 'kom' },
      { name: 'Markeri', quantity: 4, unit: 'kom' },
    ],
    visibility: 'PUBLIC',
    status: 'PUBLISHED',
  },
  {
    title: 'Pantomima',
    shortDescription: 'Igra pantomime gde igrači pokretima objašnjavaju pojmove svojim timovima.',
    description: 'Jedan član tima izvlači pojam i bez reči, samo pokretima, pokušava da ga objasni svom timu. Tim ima 60 sekundi da pogodi. Pojmovi mogu biti: životinje, profesije, filmovi, predmeti, radnje.',
    instructions: '1. Pripremite kartice sa pojmovima\n2. Podelite u timove\n3. Jedan igrač pantomimom prikazuje pojam\n4. Tim pogađa u roku od 60s\n5. Rotirajte igrače',
    ageMin: 7,
    ageMax: 18,
    recommendedParticipantsMin: 4,
    recommendedParticipantsMax: 20,
    durationMinutes: 20,
    locationType: 'indoor',
    category: 'creative',
    tags: ['pantomima', 'zabava', 'komunikacija'],
    outcomes: ['Neverbalna komunikacija', 'Kreativnost', 'Brzo razmišljanje'],
    preparationLevel: 'minimal',
    estimatedCost: 50,
    safetyNotes: '',
    materials: [
      { name: 'Kartice sa pojmovima', quantity: 50, unit: 'kom' },
    ],
    visibility: 'PUBLIC',
    status: 'PUBLISHED',
  },
  {
    title: 'Takmičenje u čvorovima',
    shortDescription: 'Izviđači se takmiče u brzini i preciznosti vezivanja različitih tipova čvorova.',
    description: 'Takmičenje u kome izviđači pokazuju svoje znanje čvorova. Može se organizovati kao pojedinačno ili timsko takmičenje. Kategorije: najbrži čvor, najprecizniji, najsloženiji, štafetno vezivanje.',
    instructions: '1. Pripremite konopce za sve učesnike\n2. Definišite listu čvorova\n3. Organizujte runde takmičenja\n4. Sudije ocenjuju brzinu i preciznost\n5. Proglasite pobednike po kategorijama',
    ageMin: 10,
    ageMax: 18,
    recommendedParticipantsMin: 3,
    recommendedParticipantsMax: 20,
    durationMinutes: 30,
    locationType: 'both',
    category: 'skill',
    tags: ['čvorovi', 'veštine', 'takmičenje'],
    outcomes: ['Usavršavanje tehnike vezivanja čvorova', 'Brzina i preciznost'],
    preparationLevel: 'minimal',
    estimatedCost: 300,
    safetyNotes: 'Koristiti odgovarajuće konopce. Pregledajte čvorove pre takmičenja.',
    materials: [
      { name: 'Konopac (2m)', quantity: 10, unit: 'kom' },
      { name: 'Štoperica', quantity: 2, unit: 'kom' },
    ],
    visibility: 'PUBLIC',
    status: 'PUBLISHED',
  },
  {
    title: 'Orijentaciona igra',
    shortDescription: 'Timovi koriste mapu i kompas da pronađu kontrolne tačke na terenu.',
    description: 'Klasična orijentaciona igra gde timovi dobijaju mapu sa označenim kontrolnim tačkama. Koristeći kompas i orijentire, pronalaze tačke i beleže šifre. Pobednik je tim koji pronađe sve tačke u najkraćem vremenu.',
    instructions: '1. Postavite kontrolne tačke na terenu\n2. Napravite mape za svaki tim\n3. Objasnite osnove orijentacije\n4. Pustite timove u razmaku od 3-5 min\n5. Pratite vreme i bodujte',
    ageMin: 12,
    ageMax: 18,
    recommendedParticipantsMin: 6,
    recommendedParticipantsMax: 30,
    durationMinutes: 60,
    locationType: 'outdoor',
    category: 'orientation',
    tags: ['orijentacija', 'mapa', 'kompas', 'priroda'],
    outcomes: ['Snalaženje u prirodi', 'Čitanje mape', 'Upotreba kompasa'],
    preparationLevel: 'extensive',
    estimatedCost: 200,
    safetyNotes: 'Obeležite granice terena. Vodite računa o vremenskim uslovima. Svi učesnici moraju imati mobilni telefon za hitne slučajeve.',
    materials: [
      { name: 'Mape', quantity: 6, unit: 'kom' },
      { name: 'Kompas', quantity: 6, unit: 'kom' },
      { name: 'Kontrolne zastavice', quantity: 10, unit: 'kom' },
      { name: 'Markeri', quantity: 4, unit: 'kom' },
    ],
    visibility: 'PUBLIC',
    status: 'PUBLISHED',
  },
];

const DEMO_MEETING = {
  title: 'Tajna kriptografije',
  shortDescription: 'Sastanak posvećen osnovama kriptografije kroz igru i praktične vežbe.',
  description: 'Na ovom sastanku izviđači će naučiti osnovne principe kriptografije — od Cezarove šifre do modernih metoda. Kroz igru "Lov na šifru" i asocijacije, praktično će primeniti naučeno. Sastanak je osmišljen za mlađe i starije izviđače.',
  ageMin: 10,
  ageMax: 18,
  recommendedParticipantsMin: 8,
  recommendedParticipantsMax: 25,
  locationType: 'both',
  category: 'educational',
  tags: ['kriptografija', 'šifre', 'logika', 'edukacija'],
  goals: ['Razumevanje osnova kriptografije', 'Praktična primena šifri', 'Razvoj logičkog razmišljanja', 'Timski rad'],
  preparationNotes: 'Pripremite štampane materijale sa šiframa. Postavite staze za Lov na šifru unapred. Proverite da li svi izviđači imaju olovke.',
  materials: [
    { name: 'Papir A4', quantity: 50, unit: 'listova' },
    { name: 'Olovke', quantity: 25, unit: 'kom' },
  ],
  totalDurationMinutes: 90,
  visibility: 'PUBLIC',
  status: 'PUBLISHED',
};

const DEMO_MEETING_ITEMS = [
  { type: 'OPENING', order: 0, title: 'Zbor i uvod', description: 'Otvaranje sastanka, najava teme', durationMinutes: 10 },
  { type: 'ACTIVITY', order: 1, title: 'Uvod u kriptografiju', description: 'Predavanje o osnovnim tipovima šifri', durationMinutes: 20, localActivityData: { title: 'Uvod u kriptografiju', shortDescription: 'Kratko predavanje o šiframa', description: 'Objasniti Cezarovu šifru, mrežnu šifru i brojčane šifre.', instructions: 'Koristiti tablu za primere.', durationMinutes: 20, materials: [{ name: 'Tabla', quantity: 1, unit: 'kom' }] } },
  { type: 'BREAK', order: 2, title: 'Pauza', description: 'Kratka pauza', durationMinutes: 5 },
  { type: 'ACTIVITY', order: 3, title: 'Lov na šifru', description: 'Timovi tragaju za skrivenim porukama', durationMinutes: 30, activityId: null }, // Will be set after activities are created
  { type: 'ACTIVITY', order: 4, title: 'Asocijacije', description: 'Igra asocijacija sa šifrovanim pojmovima', durationMinutes: 15, activityId: null }, // Will be set after activities are created
  { type: 'CLOSING', order: 5, title: 'Zbor i kraj', description: 'Završna reč, najava sledećeg sastanka', durationMinutes: 10 },
];

async function seed() {
  console.log('🌱 Pokrećem seed podataka...\n');

  // Create demo activities
  console.log('📚 Kreiram demo aktivnosti...');
  const activityRefs = [];
  for (const activityData of DEMO_ACTIVITIES) {
    const ref = await db.collection('activities').add({
      ...activityData,
      authorIds: ['demo_author'],
      primaryAuthorId: 'demo_author',
      attachmentIds: [],
      imageIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    activityRefs.push(ref.id);
    console.log(`  ✅ ${activityData.title} (${ref.id})`);
  }

  // Create demo meeting
  console.log('\n📋 Kreiram demo sastanak...');
  const meetingRef = await db.collection('meetings').add({
    ...DEMO_MEETING,
    authorIds: ['demo_author'],
    primaryAuthorId: 'demo_author',
    attachmentIds: [],
    imageIds: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  console.log(`  ✅ ${DEMO_MEETING.title} (${meetingRef.id})`);

  // Create meeting items
  console.log('\n📝 Kreiram stavke sastanka...');
  for (const itemData of DEMO_MEETING_ITEMS) {
    const item = { ...itemData, meetingId: meetingRef.id };
    
    // Link to real activities (Lov na šifru = first activity, Asocijacije = second)
    if (item.title === 'Lov na šifru' && activityRefs[0]) {
      item.activityId = activityRefs[0];
    }
    if (item.title === 'Asocijacije' && activityRefs[1]) {
      item.activityId = activityRefs[1];
    }
    
    await db.collection('meetings').doc(meetingRef.id).collection('items').add(item);
    console.log(`  ✅ ${item.title} (${item.type})`);
  }

  console.log('\n🎉 Seed završen!');
  console.log(`   Aktivnosti: ${activityRefs.length}`);
  console.log(`   Sastanak: ${meetingRef.id}`);
  console.log('\n💡 Savet: Da bi demo sadržaj bio vidljiv, potrebno je da u Firestore Rules bude dozvoljeno čitanje published/public dokumenata.');
  console.log('   Ako u bazi nema "demo_author" korisnika, dodaj ga ručno ili promeni authorIds u seed skripti.');
}

seed().then(() => process.exit(0)).catch((err) => {
  console.error('❌ Greška pri seedovanju:', err);
  process.exit(1);
});
