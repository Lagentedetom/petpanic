// Etiquetas de la ficha para el veterinario, en el idioma del veterinario.
//
// Van fijas aquí y no en i18n porque no dependen del idioma de la app sino del
// país de destino, y porque así la ficha se enseña sin conexión. Lo que escribe
// el dueño (alergias, síntomas…) lo traduce la función `vet-sheet`.

import type { SheetLanguage } from './travelRules';

export interface SheetLabels {
  title: string;
  intro: string;
  species: { perro: string; gato: string; otro: string };
  name: string; breed: string; color: string; sex: string; male: string; female: string;
  sterilized: string; yes: string; no: string; age: string; years: string; months: string;
  birth: string; weight: string; microchip: string; passport: string;
  rabies: string; rabiesValid: string; otherVaccines: string; allergies: string;
  conditions: string; medications: string; surgeries: string; diet: string; notes: string;
  traits: string; usualVet: string; owner: string; now: string; none: string;
  machine: string;
}

export const SHEET_LABELS: Record<SheetLanguage, SheetLabels> = {
  es: {
    title: 'Ficha clínica', intro: 'Hola. Viajamos con este animal. Este es su historial.',
    species: { perro: 'Perro', gato: 'Gato', otro: 'Otro' },
    name: 'Nombre', breed: 'Raza', color: 'Color', sex: 'Sexo', male: 'Macho', female: 'Hembra',
    sterilized: 'Esterilizado', yes: 'Sí', no: 'No', age: 'Edad', years: 'años', months: 'meses',
    birth: 'Nacimiento', weight: 'Peso', microchip: 'Microchip', passport: 'Pasaporte UE',
    rabies: 'Vacuna de la rabia', rabiesValid: 'válida hasta', otherVaccines: 'Otras vacunas',
    allergies: 'Alergias', conditions: 'Enfermedades y problemas crónicos', medications: 'Medicación actual',
    surgeries: 'Operaciones', diet: 'Alimentación', notes: 'Otras observaciones', traits: 'Carácter',
    usualVet: 'Veterinario habitual', owner: 'Contacto del dueño', now: 'Lo que le pasa ahora', none: '—',
    machine: 'Texto del dueño traducido automáticamente. Ante cualquier duda, pregunte.',
  },
  ca: {
    title: 'Fitxa clínica', intro: 'Hola. Viatgem amb aquest animal. Aquest és el seu historial.',
    species: { perro: 'Gos', gato: 'Gat', otro: 'Altre' },
    name: 'Nom', breed: 'Raça', color: 'Color', sex: 'Sexe', male: 'Mascle', female: 'Femella',
    sterilized: 'Esterilitzat', yes: 'Sí', no: 'No', age: 'Edat', years: 'anys', months: 'mesos',
    birth: 'Naixement', weight: 'Pes', microchip: 'Microxip', passport: 'Passaport UE',
    rabies: 'Vacuna de la ràbia', rabiesValid: 'vàlida fins a', otherVaccines: 'Altres vacunes',
    allergies: 'Al·lèrgies', conditions: 'Malalties i problemes crònics', medications: 'Medicació actual',
    surgeries: 'Operacions', diet: 'Alimentació', notes: 'Altres observacions', traits: 'Caràcter',
    usualVet: 'Veterinari habitual', owner: "Contacte de l'amo", now: 'El que li passa ara', none: '—',
    machine: "Text de l'amo traduït automàticament. Davant qualsevol dubte, pregunteu.",
  },
  eu: {
    title: 'Fitxa klinikoa', intro: 'Kaixo. Animalia honekin bidaiatzen ari gara. Hau da bere historia klinikoa.',
    species: { perro: 'Txakurra', gato: 'Katua', otro: 'Beste bat' },
    name: 'Izena', breed: 'Arraza', color: 'Kolorea', sex: 'Sexua', male: 'Arra', female: 'Emea',
    sterilized: 'Antzututa', yes: 'Bai', no: 'Ez', age: 'Adina', years: 'urte', months: 'hilabete',
    birth: 'Jaiotza', weight: 'Pisua', microchip: 'Mikrotxipa', passport: 'EBko pasaportea',
    rabies: 'Amorruaren aurkako txertoa', rabiesValid: 'iraungitze-data', otherVaccines: 'Beste txerto batzuk',
    allergies: 'Alergiak', conditions: 'Gaixotasunak eta arazo kronikoak', medications: 'Egungo medikazioa',
    surgeries: 'Ebakuntzak', diet: 'Elikadura', notes: 'Beste oharrak', traits: 'Izaera',
    usualVet: 'Ohiko albaitaria', owner: 'Jabearen harremana', now: 'Orain gertatzen zaiona', none: '—',
    machine: 'Jabearen testua automatikoki itzulita. Zalantzarik baduzu, galdetu.',
  },
  gl: {
    title: 'Ficha clínica', intro: 'Ola. Viaxamos con este animal. Este é o seu historial.',
    species: { perro: 'Can', gato: 'Gato', otro: 'Outro' },
    name: 'Nome', breed: 'Raza', color: 'Cor', sex: 'Sexo', male: 'Macho', female: 'Femia',
    sterilized: 'Esterilizado', yes: 'Si', no: 'Non', age: 'Idade', years: 'anos', months: 'meses',
    birth: 'Nacemento', weight: 'Peso', microchip: 'Microchip', passport: 'Pasaporte UE',
    rabies: 'Vacina da rabia', rabiesValid: 'válida ata', otherVaccines: 'Outras vacinas',
    allergies: 'Alerxias', conditions: 'Enfermidades e problemas crónicos', medications: 'Medicación actual',
    surgeries: 'Operacións', diet: 'Alimentación', notes: 'Outras observacións', traits: 'Carácter',
    usualVet: 'Veterinario habitual', owner: 'Contacto do dono', now: 'O que lle pasa agora', none: '—',
    machine: 'Texto do dono traducido automaticamente. Ante calquera dúbida, pregunte.',
  },
  en: {
    title: 'Medical record', intro: 'Hello. We are travelling with this animal. This is its medical history.',
    species: { perro: 'Dog', gato: 'Cat', otro: 'Other' },
    name: 'Name', breed: 'Breed', color: 'Colour', sex: 'Sex', male: 'Male', female: 'Female',
    sterilized: 'Neutered', yes: 'Yes', no: 'No', age: 'Age', years: 'years', months: 'months',
    birth: 'Date of birth', weight: 'Weight', microchip: 'Microchip', passport: 'EU pet passport',
    rabies: 'Rabies vaccine', rabiesValid: 'valid until', otherVaccines: 'Other vaccines',
    allergies: 'Allergies', conditions: 'Diseases and chronic conditions', medications: 'Current medication',
    surgeries: 'Surgeries', diet: 'Diet', notes: 'Other notes', traits: 'Temperament',
    usualVet: 'Usual vet', owner: 'Owner contact', now: 'What is happening now', none: '—',
    machine: "Owner's text, machine-translated. If anything is unclear, please ask.",
  },
  fr: {
    title: 'Fiche médicale', intro: 'Bonjour. Nous voyageons avec cet animal. Voici son dossier médical.',
    species: { perro: 'Chien', gato: 'Chat', otro: 'Autre' },
    name: 'Nom', breed: 'Race', color: 'Robe', sex: 'Sexe', male: 'Mâle', female: 'Femelle',
    sterilized: 'Stérilisé', yes: 'Oui', no: 'Non', age: 'Âge', years: 'ans', months: 'mois',
    birth: 'Date de naissance', weight: 'Poids', microchip: 'Puce électronique', passport: 'Passeport européen',
    rabies: 'Vaccin antirabique', rabiesValid: "valable jusqu'au", otherVaccines: 'Autres vaccins',
    allergies: 'Allergies', conditions: 'Maladies et affections chroniques', medications: 'Traitement en cours',
    surgeries: 'Opérations', diet: 'Alimentation', notes: 'Autres remarques', traits: 'Caractère',
    usualVet: 'Vétérinaire habituel', owner: 'Contact du propriétaire', now: 'Ce qui se passe maintenant', none: '—',
    machine: 'Texte du propriétaire traduit automatiquement. En cas de doute, demandez-lui.',
  },
  it: {
    title: 'Scheda clinica', intro: 'Buongiorno. Viaggiamo con questo animale. Questa è la sua storia clinica.',
    species: { perro: 'Cane', gato: 'Gatto', otro: 'Altro' },
    name: 'Nome', breed: 'Razza', color: 'Mantello', sex: 'Sesso', male: 'Maschio', female: 'Femmina',
    sterilized: 'Sterilizzato', yes: 'Sì', no: 'No', age: 'Età', years: 'anni', months: 'mesi',
    birth: 'Data di nascita', weight: 'Peso', microchip: 'Microchip', passport: 'Passaporto europeo',
    rabies: 'Vaccino antirabbico', rabiesValid: 'valido fino al', otherVaccines: 'Altri vaccini',
    allergies: 'Allergie', conditions: 'Malattie e patologie croniche', medications: 'Terapia in corso',
    surgeries: 'Interventi chirurgici', diet: 'Alimentazione', notes: 'Altre note', traits: 'Carattere',
    usualVet: 'Veterinario abituale', owner: 'Contatto del proprietario', now: 'Cosa succede adesso', none: '—',
    machine: 'Testo del proprietario tradotto automaticamente. In caso di dubbio, chiedete.',
  },
  pt: {
    title: 'Ficha clínica', intro: 'Olá. Viajamos com este animal. Este é o seu historial clínico.',
    species: { perro: 'Cão', gato: 'Gato', otro: 'Outro' },
    name: 'Nome', breed: 'Raça', color: 'Pelagem', sex: 'Sexo', male: 'Macho', female: 'Fêmea',
    sterilized: 'Esterilizado', yes: 'Sim', no: 'Não', age: 'Idade', years: 'anos', months: 'meses',
    birth: 'Data de nascimento', weight: 'Peso', microchip: 'Microchip', passport: 'Passaporte europeu',
    rabies: 'Vacina antirrábica', rabiesValid: 'válida até', otherVaccines: 'Outras vacinas',
    allergies: 'Alergias', conditions: 'Doenças e problemas crónicos', medications: 'Medicação atual',
    surgeries: 'Cirurgias', diet: 'Alimentação', notes: 'Outras observações', traits: 'Temperamento',
    usualVet: 'Veterinário habitual', owner: 'Contacto do dono', now: 'O que se passa agora', none: '—',
    machine: 'Texto do dono traduzido automaticamente. Em caso de dúvida, pergunte.',
  },
  de: {
    title: 'Gesundheitsakte', intro: 'Guten Tag. Wir sind mit diesem Tier auf Reisen. Hier ist seine Krankengeschichte.',
    species: { perro: 'Hund', gato: 'Katze', otro: 'Andere' },
    name: 'Name', breed: 'Rasse', color: 'Fellfarbe', sex: 'Geschlecht', male: 'Rüde / Kater', female: 'Hündin / Kätzin',
    sterilized: 'Kastriert', yes: 'Ja', no: 'Nein', age: 'Alter', years: 'Jahre', months: 'Monate',
    birth: 'Geburtsdatum', weight: 'Gewicht', microchip: 'Mikrochip', passport: 'EU-Heimtierausweis',
    rabies: 'Tollwutimpfung', rabiesValid: 'gültig bis', otherVaccines: 'Weitere Impfungen',
    allergies: 'Allergien', conditions: 'Erkrankungen und chronische Leiden', medications: 'Aktuelle Medikamente',
    surgeries: 'Operationen', diet: 'Fütterung', notes: 'Sonstiges', traits: 'Wesen',
    usualVet: 'Haustierarzt', owner: 'Kontakt des Halters', now: 'Was gerade los ist', none: '—',
    machine: 'Text des Halters, maschinell übersetzt. Bei Unklarheiten bitte nachfragen.',
  },
  nl: {
    title: 'Medisch dossier', intro: 'Goedendag. We reizen met dit dier. Dit is zijn medische geschiedenis.',
    species: { perro: 'Hond', gato: 'Kat', otro: 'Ander' },
    name: 'Naam', breed: 'Ras', color: 'Vachtkleur', sex: 'Geslacht', male: 'Mannelijk', female: 'Vrouwelijk',
    sterilized: 'Gecastreerd / gesteriliseerd', yes: 'Ja', no: 'Nee', age: 'Leeftijd', years: 'jaar', months: 'maanden',
    birth: 'Geboortedatum', weight: 'Gewicht', microchip: 'Chip', passport: 'Europees dierenpaspoort',
    rabies: 'Rabiësvaccinatie', rabiesValid: 'geldig tot', otherVaccines: 'Andere vaccinaties',
    allergies: 'Allergieën', conditions: 'Ziektes en chronische aandoeningen', medications: 'Huidige medicatie',
    surgeries: 'Operaties', diet: 'Voeding', notes: 'Overige opmerkingen', traits: 'Karakter',
    usualVet: 'Vaste dierenarts', owner: 'Contact eigenaar', now: 'Wat er nu aan de hand is', none: '—',
    machine: 'Tekst van de eigenaar, automatisch vertaald. Vraag het bij twijfel.',
  },
};
