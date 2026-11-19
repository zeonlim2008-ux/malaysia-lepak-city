// NPC names: Malay, Chinese and Indian Malaysian names, always matched to the character's gender
// (0 = boy / man, 1 = girl / woman). Pedestrian names are deterministic per id so every player sees the same name.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const seeded = s => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  const MALAY = [
    ['Ahmad', 'Ali', 'Amir', 'Azman', 'Azlan', 'Aiman', 'Danial', 'Faizal', 'Farid', 'Firdaus', 'Hafiz', 'Hakim', 'Haziq', 'Hisham', 'Ikhwan', 'Imran', 'Iskandar', 'Kamal', 'Khairul', 'Luqman', 'Mazlan', 'Nazri', 'Rahman', 'Razak', 'Rizal', 'Rosli', 'Shahrul', 'Syafiq', 'Zaki', 'Zul'],
    ['Aina', 'Ain', 'Aisyah', 'Aida', 'Amira', 'Balqis', 'Farah', 'Fatimah', 'Fatin', 'Hajar', 'Hani', 'Huda', 'Intan', 'Izzati', 'Liyana', 'Maisarah', 'Mira', 'Nadia', 'Nora', 'Nurul', 'Rosnah', 'Salmah', 'Siti', 'Sofia', 'Syahirah', 'Ton', 'Wani', 'Yati', 'Zainab', 'Zarina'],
  ];
  const CN_SURNAME = ['Tan', 'Lim', 'Lee', 'Wong', 'Ng', 'Chong', 'Chan', 'Ong', 'Goh', 'Teo', 'Yap', 'Low', 'Chin', 'Leong', 'Khoo', 'Lau', 'Foo', 'Cheah'];
  const CN_GIVEN = [
    ['Wei Ming', 'Wei Jie', 'Jun Hao', 'Zhi Hao', 'Kok Leong', 'Chee Keong', 'Boon Hock', 'Kah Wai', 'Yong Sheng', 'Kian Seng'],
    ['Mei Ling', 'Hui Min', 'Xin Yi', 'Li Ying', 'Pei Shan', 'Siew Lan', 'Jia Hui', 'Wen Qi', 'Kar Mun', 'Yee Ling'],
  ];
  const CN_AH = [['Ah Seng', 'Ah Kow', 'Ah Chong', 'Ah Boy', 'Ah Beng', 'Ah Hock', 'Ah Keong'], ['Ah Lian', 'Ah Mui', 'Ah Hoon', 'Ah Moi', 'Ah Ying']];
  const CN_EN = [['Jason', 'Kelvin', 'Marcus', 'Daniel', 'Ryan', 'Alvin', 'Kenny', 'Vincent', 'Jacky', 'Desmond'], ['Jessica', 'Michelle', 'Rachel', 'Vivian', 'Joanne', 'Cheryl', 'Angeline', 'Grace', 'Jasmine', 'Karen']];
  const INDIAN = [
    ['Raju', 'Kumar', 'Ganesh', 'Suresh', 'Ravi', 'Muthu', 'Arjun', 'Vikram', 'Prakash', 'Rajesh', 'Sanjay', 'Karthik', 'Siva', 'Mani', 'Gopal', 'Ramesh', 'Thinesh', 'Vijay', 'Kavin', 'Naveen'],
    ['Devi', 'Priya', 'Kamala', 'Lakshmi', 'Meena', 'Kavitha', 'Anjali', 'Divya', 'Shalini', 'Revathi', 'Sangeetha', 'Geetha', 'Nisha', 'Kalai', 'Thilaga', 'Vani', 'Malar', 'Indra', 'Saraswathi', 'Yamuna'],
  ];
  // everyday forms of address, by gender
  const T = {
    malay: [['Pak Cik', 'Abang', 'Encik', 'Adik', 'Bro', 'Cikgu', 'Tok', ''], ['Mak Cik', 'Kak', 'Puan', 'Cik', 'Adik', 'Cikgu', 'Opah', '']],
    cn: [['Uncle', 'Mr.'], ['Auntie', 'Ms.']],
    indian: [['Uncle', 'Anneh', 'Encik', 'Mr.', ''], ['Auntie', 'Akka', 'Puan', 'Ms.', '']],
  };
  const g01 = g => (g === 1 ? 1 : 0);

  // one name of a random community, e.g. "Mak Cik Rosnah", "Uncle Lim", "Ah Seng", "Jessica Tan", "Anneh Muthu"
  function person(gender, r) {
    const g = g01(gender), e = r();
    if (e < 0.4) { const t = pick(T.malay[g], r); return (t ? t + ' ' : '') + pick(MALAY[g], r); }
    if (e < 0.72) {
      const f = r();
      if (f < 0.3) return pick(T.cn[g], r) + ' ' + pick(CN_SURNAME, r);
      if (f < 0.55) return pick(CN_AH[g], r);
      if (f < 0.8) return pick(CN_GIVEN[g], r);
      return pick(CN_EN[g], r) + ' ' + pick(CN_SURNAME, r);
    }
    const t = pick(T.indian[g], r); return (t ? t + ' ' : '') + pick(INDIAN[g], r);
  }
  // formal name for officers and office workers: "Wong", "Hafiz", "Ganesh", "Siti"
  function formal(gender, r) { const g = g01(gender), e = r(); return e < 0.45 ? pick(MALAY[g], r) : e < 0.75 ? pick(CN_SURNAME, r) : pick(INDIAN[g], r); }

  // A fixed, shuffled list per gender: pedestrian #i always gets the same name, and different ids never repeat
  // a name until the whole list has been used.
  const LISTS = [0, 1].map(g => {
    const r = seeded(4242 + g), seen = new Set(), out = [];
    for (let k = 0; k < 4000 && out.length < 240; k++) { const n = person(g, r); if (!seen.has(n)) { seen.add(n); out.push(n); } }
    return out;
  });

  MGC.names = {
    // pedestrians and anyone else with a shared id (same name on every player's screen)
    ped(gender, id) { const L = LISTS[g01(gender)]; return L[((id | 0) * 37 + 11) % L.length]; },
    person: (gender, r = Math.random) => person(gender, r),
    // a driver pulled out of a car, or the owner who comes back for it
    driver(gender, r = Math.random) { return r() < 0.35 ? pick(g01(gender) ? ['Auntie Driver', 'Kak Teksi', 'Datin Myvi', 'Kak Grab'] : ['Uncle Driver', 'Abang Grab', 'Boss Lorry', 'Abang Vellfire'], r) : person(gender, r); },
    // an ordinary motorbike rider
    rider(gender, r = Math.random) { return r() < 0.4 ? pick(g01(gender) ? ['Kak Grob', 'Minah Motor', 'Kak Despatch'] : ['Abang Despatch', 'Mat Motor', 'Abang Grob'], r) : person(gender, r); },
    // mat rempit (boys) / minah rempit (girls)
    rempit(gender, r = Math.random) { return g01(gender) ? 'Minah Rempit ' + pick(['Ina', 'Tasha', 'Ecah', 'Mira', 'Ika', 'Yaya'], r) : 'Mat Rempit ' + pick(['Boy', 'Along', 'Pian', 'Joe', 'Acap', 'Din', 'Zul', 'Apek'], r); },
    // police and JPJ officers: rank + name
    officer(kind, gender, r = Math.random) { return (kind === 'jpj' ? 'Pegawai JPJ' : pick(['Konstabel', 'Konstabel', 'Koperal', 'Sarjan', 'Inspektor'], r)) + ' ' + formal(gender, r); },
    // office workers at rush hour: "Encik Hafiz (HR)", "Ms. Wong (Legal)"
    worker(gender, r = Math.random) {
      const g = g01(gender), e = r(), dept = pick(['HR', 'Finance', 'IT', 'Audit', 'Sales', 'Admin', 'Bank', 'Marketing', 'Engineer', 'Legal', 'Ops', 'Intern'], r);
      const nm = e < 0.45 ? (g ? 'Cik ' : 'Encik ') + pick(MALAY[g], r) : e < 0.75 ? (g ? 'Ms. ' : 'Mr. ') + pick(CN_SURNAME, r) : (g ? 'Ms. ' : 'Mr. ') + pick(INDIAN[g], r);
      return `${nm} (${dept})`;
    },
    // someone you never see (a Grob passenger or delivery customer): any gender
    anyone(r = Math.random) { return person(r() < 0.5 ? 0 : 1, r); },
    lists: LISTS,
  };
})();
