/*
 * Reference data for the AfriTaboo Grid form (copied from ../taboo/data.js, themes removed).
 * Ethnic groups and languages are SUGGESTIONS only: participants can always
 * type their own answer. Lists are deliberately non-exhaustive.
 */
(function () {
  // [name, ethnic-group suggestions, language suggestions]
  const C = [
    ["Algeria", "Arab; Amazigh (Kabyle); Chaoui; Mozabite; Tuareg", "Algerian Arabic (Darja); Kabyle; Tamazight; Chaoui; French"],
    ["Angola", "Ovimbundu; Ambundu; Bakongo; Lunda-Chokwe; Nyaneka-Nkhumbi; Ovambo", "Portuguese; Umbundu; Kimbundu; Kikongo; Chokwe"],
    ["Benin", "Fon; Adja; Yoruba (Nago); Bariba; Fulani; Dendi; Gun; Ditammari", "French; Fon; Yoruba; Gun; Bariba; Fulfulde; Dendi"],
    ["Botswana", "Tswana (Batswana); Kalanga; San (Basarwa); Herero; Bayei; Mbukushu", "Setswana; English; Kalanga"],
    ["Burkina Faso", "Mossi; Fulani; Gurunsi; Bobo; Gurma; Senufo; Lobi; Bissa; Dioula; Samo", "French; Mooré; Dioula; Fulfulde; Gourmanché"],
    ["Burundi", "Barundi", "Kirundi; French; English; Swahili"],
    ["Cabo Verde", "Cape Verdean (Badiu); Cape Verdean (Sampadjudu)", "Portuguese; Cape Verdean Creole (Kabuverdianu)"],
    ["Cameroon", "Bamileke; Beti; Fang; Bulu; Duala; Fulani; Bassa; Bamum; Tikar; Kirdi; Nso; Kom", "French; English; Cameroonian Pidgin; Camfranglais; Fulfulde; Ewondo; Duala; Bassa; Ghomala'"],
    ["Central African Republic", "Gbaya; Banda; Mandja; Sara; Mbum; Ngbaka; Yakoma; Zande", "Sango; French"],
    ["Chad", "Sara; Chadian Arab; Kanembu; Zaghawa; Hadjarai; Maba; Toubou; Gorane", "Chadian Arabic; French; Sara; Kanembu"],
    ["Comoros", "Comorian (Wangazidja); Comorian (Wamwali); Comorian (Wanzuani)", "Comorian (Shikomori); Arabic; French"],
    ["Congo (Republic)", "Kongo; Teke; Mbochi; Sangha; Vili; Lari", "French; Lingala; Kituba (Munukutuba); Lari"],
    ["Congo (DRC)", "Luba; Kongo; Mongo; Lunda; Tetela; Nande; Ngbandi; Zande; Shi; Lega", "French; Lingala; Swahili; Kikongo; Tshiluba"],
    ["Côte d'Ivoire", "Baoulé; Agni; Bété; Senufo; Malinké; Dioula; Dan (Yacouba); Gouro; Attié; Abbey; Lobi", "French; Dioula; Baoulé; Bété; Senufo; Nouchi"],
    ["Djibouti", "Somali (Issa); Afar; Arab", "French; Arabic; Somali; Afar"],
    ["Egypt", "Egyptian; Nubian; Bedouin; Copt; Siwi (Amazigh)", "Egyptian Arabic; English; Nubian; Siwi"],
    ["Equatorial Guinea", "Fang; Bubi; Ndowe; Annobonese; Bujeba", "Spanish; French; Portuguese; Fang; Bube"],
    ["Eritrea", "Tigrinya; Tigre; Saho; Afar; Bilen; Kunama; Nara; Rashaida; Hedareb", "Tigrinya; Tigre; Arabic; English"],
    ["Eswatini", "Swazi", "siSwati; English"],
    ["Ethiopia", "Oromo; Amhara; Somali; Tigrayan; Sidama; Gurage; Welayta; Afar; Hadiya; Gamo; Gedeo; Silte", "Amharic; Afaan Oromo; Tigrinya; Somali; Sidaamu Afoo; Afar; Wolaytta; Gurage"],
    ["Gabon", "Fang; Punu; Nzebi; Myene; Kota; Teke; Bapounou", "French; Fang; Punu; Nzebi; Myene"],
    ["Gambia", "Mandinka; Fula; Wolof; Jola; Serahule (Soninke); Serer; Manjago", "English; Mandinka; Wolof; Fula; Jola"],
    ["Ghana", "Akan (Asante); Akan (Fante); Akan (Akuapem); Akan (other); Ewe; Ga; Dangme; Dagomba; Mamprusi; Gonja; Nzema; Frafra; Dagaaba; Kusasi", "English; Twi; Fante; Ewe; Ga; Dagbani; Dangme; Hausa; Nzema; Ghanaian Pidgin"],
    ["Guinea", "Fula (Peul); Malinké (Maninka); Susu; Kissi; Kpelle (Guerzé); Toma", "French; Pular; Maninka; Susu"],
    ["Guinea-Bissau", "Balanta; Fula; Mandinka; Manjaco; Papel; Bijagó; Mancanha", "Portuguese; Guinea-Bissau Creole (Kriol); Balanta; Pular"],
    ["Kenya", "Kikuyu; Luhya; Kalenjin; Luo; Kamba; Somali; Kisii (Abagusii); Mijikenda; Meru; Maasai; Turkana; Embu; Taita; Samburu; Pokot; Swahili", "Swahili; English; Sheng; Gikuyu; Dholuo; Luhya; Kalenjin; Kamba; Ekegusii; Kimeru; Maa"],
    ["Lesotho", "Basotho", "Sesotho; English"],
    ["Liberia", "Kpelle; Bassa; Grebo; Gio (Dan); Mano; Kru; Lorma; Kissi; Gola; Vai; Mandingo; Americo-Liberian", "English; Liberian English (Kolokwa); Kpelle; Bassa; Vai"],
    ["Libya", "Arab; Amazigh; Tuareg; Toubou", "Libyan Arabic; Tamazight"],
    ["Madagascar", "Merina; Betsimisaraka; Betsileo; Tsimihety; Sakalava; Antandroy; Antaisaka; Antanosy", "Malagasy; French"],
    ["Malawi", "Chewa; Lomwe; Yao; Ngoni; Tumbuka; Sena; Tonga; Nyanja; Ngonde", "Chichewa; English; Chiyao; Chitumbuka; Lomwe; Sena"],
    ["Mali", "Bambara; Fula (Peul); Soninke; Senufo; Dogon; Malinké; Songhai; Tuareg; Bobo; Bozo; Minianka", "Bambara; French; Fulfulde; Songhay; Soninke; Tamasheq; Dogon"],
    ["Mauritania", "Bidhan (Moor); Haratin; Halpulaar (Fula); Soninke; Wolof", "Hassaniya Arabic; French; Pulaar; Soninke; Wolof"],
    ["Mauritius", "Indo-Mauritian; Creole; Sino-Mauritian; Franco-Mauritian", "Mauritian Creole (Kreol); English; French; Bhojpuri"],
    ["Morocco", "Arab; Amazigh (Riffian); Amazigh (Shilha); Amazigh (Central Atlas); Sahrawi; Gnawa", "Moroccan Arabic (Darija); Tamazight; Tashelhit; Tarifit; French; Hassaniya"],
    ["Mozambique", "Makhuwa; Tsonga (Changana); Lomwe; Sena; Ndau; Chopi; Makonde; Yao; Chuwabu", "Portuguese; Emakhuwa; Xichangana; Elomwe; Cisena; Echuwabo"],
    ["Namibia", "Ovambo; Kavango; Herero; Himba; Damara; Nama; Lozi; Tswana; San; Afrikaner; Baster", "English; Oshiwambo; Afrikaans; Otjiherero; Khoekhoegowab; Rukwangali; Silozi"],
    ["Niger", "Hausa; Zarma-Songhai; Tuareg; Fula; Kanuri; Toubou; Arab; Gourmantché", "French; Hausa; Zarma; Tamasheq; Fulfulde; Kanuri"],
    ["Nigeria", "Yoruba; Hausa; Igbo; Fulani; Ijaw; Kanuri; Ibibio; Tiv; Edo (Bini); Nupe; Urhobo; Igala; Idoma; Efik; Annang; Isoko; Itsekiri; Ebira; Gbagyi; Berom; Esan", "English; Nigerian Pidgin; Yoruba; Hausa; Igbo; Fulfulde; Kanuri; Ijaw; Ibibio; Tiv; Edo; Efik; Urhobo; Nupe; Igala; Idoma"],
    ["Rwanda", "Banyarwanda", "Kinyarwanda; English; French; Swahili"],
    ["São Tomé and Príncipe", "Forro; Angolar; Tonga; Mestiço", "Portuguese; Forro (Santome); Angolar; Principense"],
    ["Senegal", "Wolof; Pulaar (Fula / Toucouleur); Serer; Jola; Mandinka; Soninke; Lebou; Bassari", "French; Wolof; Pulaar; Serer; Jola; Mandinka"],
    ["Seychelles", "Seychellois Creole", "Seychellois Creole; English; French"],
    ["Sierra Leone", "Temne; Mende; Limba; Kono; Krio; Fula; Kuranko; Sherbro; Susu; Loko", "English; Krio; Temne; Mende; Limba"],
    ["Somalia", "Somali; Somali Bantu; Benadiri; Bajuni", "Somali; Maay Maay; Arabic"],
    ["South Africa", "Zulu; Xhosa; Pedi (Northern Sotho); Tswana; Sotho; Tsonga; Swazi; Venda; Ndebele; Afrikaner; Coloured; Indian South African; Cape Malay; English-speaking", "isiZulu; isiXhosa; Afrikaans; English; Sepedi; Setswana; Sesotho; Xitsonga; siSwati; Tshivenda; isiNdebele"],
    ["South Sudan", "Dinka (Jieng); Nuer (Naath); Shilluk (Chollo); Zande; Bari; Murle; Acholi; Toposa; Lotuko; Moru", "English; Juba Arabic; Dinka; Nuer; Bari; Zande"],
    ["Sudan", "Sudanese Arab; Nubian; Beja; Fur; Nuba; Zaghawa; Masalit; Fallata", "Sudanese Arabic; English; Bedawi (Beja); Nobiin; Fur"],
    ["Tanzania", "Sukuma; Nyamwezi; Chagga; Haya; Hehe; Gogo; Makonde; Maasai; Nyakyusa; Zaramo; Swahili; Zanzibari; Iraqw", "Swahili; English; Sukuma; Chagga; Haya; Maa"],
    ["Togo", "Ewe; Kabye; Tem (Kotokoli); Mina; Moba; Gurma; Lamba", "French; Ewe; Kabiyè; Mina (Gen)"],
    ["Tunisia", "Arab; Amazigh", "Tunisian Arabic (Derja); French; Tamazight"],
    ["Uganda", "Baganda; Banyankole; Basoga; Bakiga; Iteso; Langi; Acholi; Bagisu; Lugbara; Banyoro; Batooro; Alur; Karamojong; Madi", "English; Luganda; Swahili; Runyankole-Rukiga; Lusoga; Acholi; Ateso; Lugbara; Lumasaba"],
    ["Western Sahara", "Sahrawi", "Hassaniya Arabic; Spanish"],
    ["Zambia", "Bemba; Tonga; Chewa; Lozi; Nsenga; Tumbuka; Ngoni; Lunda; Kaonde; Luvale; Lala; Namwanga", "English; Bemba; Nyanja; Tonga; Lozi; Kaonde; Lunda; Luvale"],
    ["Zimbabwe", "Shona (Zezuru); Shona (Karanga); Shona (Manyika); Shona (Korekore); Ndau; Ndebele; Tonga; Kalanga; Venda; Shangaan (Tsonga); Nambya", "English; Shona; isiNdebele; Tonga; Kalanga; Venda; Shangani"]
  ];

  const split = (s) => s.split(";").map((x) => x.trim()).filter(Boolean);
  const COUNTRIES = C.map(([name, eth, lang]) => ({ name, ethnic: split(eth), languages: split(lang) }));

  // Widely spoken languages offered regardless of country.
  const COMMON_LANGUAGES = ["English", "French", "Arabic", "Portuguese", "Swahili", "Hausa", "Yoruba", "Igbo", "Amharic", "Afaan Oromo", "Somali", "Lingala", "isiZulu", "Wolof", "Fulfulde / Pulaar", "Spanish"];

  const RELIGIONS = [
    { id: "christian_catholic", en: "Christianity: Catholic", fr: "Christianisme : catholique" },
    { id: "christian_protestant", en: "Christianity: Protestant (Anglican, Methodist, Baptist…)", fr: "Christianisme : protestant (anglican, méthodiste, baptiste…)" },
    { id: "christian_pentecostal", en: "Christianity: Pentecostal / Evangelical", fr: "Christianisme : pentecôtiste / évangélique" },
    { id: "christian_orthodox", en: "Christianity: Orthodox (Ethiopian, Coptic, Eritrean…)", fr: "Christianisme : orthodoxe (éthiopien, copte, érythréen…)" },
    { id: "christian_aic", en: "Christianity: African Initiated Church (Aladura, ZCC, Kimbanguist…)", fr: "Christianisme : Église d'initiative africaine (Aladura, ZCC, kimbanguiste…)" },
    { id: "christian_other", en: "Christianity: other / non-denominational", fr: "Christianisme : autre / non dénominationnel" },
    { id: "islam_sunni", en: "Islam: Sunni", fr: "Islam : sunnite" },
    { id: "islam_sufi", en: "Islam: Sufi order (Tijaniyya, Mouride, Qadiriyya…)", fr: "Islam : confrérie soufie (Tidjaniyya, mouride, Qadiriyya…)" },
    { id: "islam_shia", en: "Islam: Shia", fr: "Islam : chiite" },
    { id: "islam_ahmadiyya", en: "Islam: Ahmadiyya", fr: "Islam : Ahmadiyya" },
    { id: "islam_other", en: "Islam: other / unspecified", fr: "Islam : autre / non précisé" },
    { id: "atr", en: "African Traditional Religion (e.g. Ifá/Òrìṣà, Vodun, Odinani, ancestral religion)", fr: "Religion traditionnelle africaine (Ifá/Òrìṣà, Vodun, culte des ancêtres…)" },
    { id: "judaism", en: "Judaism", fr: "Judaïsme" },
    { id: "hinduism", en: "Hinduism", fr: "Hindouisme" },
    { id: "bahai", en: "Bahá'í", fr: "Bahá'í" },
    { id: "spiritual", en: "Spiritual, not religious", fr: "Spirituel·le, sans religion" },
    { id: "none", en: "No religion", fr: "Sans religion" },
    { id: "other", en: "Other", fr: "Autre" },
    { id: "prefer_not", en: "Prefer not to say", fr: "Je préfère ne pas répondre" }
  ];

  const RELIGIONS_AR = {
    christian_catholic: "المسيحية: كاثوليك",
    christian_protestant: "المسيحية: بروتستانت (أنجليكان، ميثوديون، معمدانيون…)",
    christian_pentecostal: "المسيحية: خمسينيون / إنجيليون",
    christian_orthodox: "المسيحية: أرثوذكس (إثيوبيون، أقباط، إريتريون…)",
    christian_aic: "المسيحية: كنيسة أفريقية مستقلة (ألادورا، ZCC، كيمبانغية…)",
    christian_other: "المسيحية: أخرى / غير طائفية",
    islam_sunni: "الإسلام: سنّة",
    islam_sufi: "الإسلام: طريقة صوفية (التيجانية، المريدية، القادرية…)",
    islam_shia: "الإسلام: شيعة",
    islam_ahmadiyya: "الإسلام: الأحمدية",
    islam_other: "الإسلام: آخر / غير محدد",
    atr: "الديانة الأفريقية التقليدية (مثل إيفا/الأوريشا، الفودون، عبادة الأسلاف)",
    judaism: "اليهودية",
    hinduism: "الهندوسية",
    bahai: "البهائية",
    spiritual: "روحاني، بلا دين محدد",
    none: "بلا دين",
    other: "آخر",
    prefer_not: "أفضّل عدم الإجابة"
  };
  RELIGIONS.forEach((r) => { if (RELIGIONS_AR[r.id]) r.ar = RELIGIONS_AR[r.id]; });

  window.AFRITABOO_DATA = { COUNTRIES, COMMON_LANGUAGES, RELIGIONS };
})();
