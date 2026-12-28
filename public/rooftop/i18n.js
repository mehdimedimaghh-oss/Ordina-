/* =====================================================================
   QR MENU — the other languages (French, Spanish, German, Russian).
   Italian and English are inside index.html and room-order.js.
   Dish names stay in Italian (as on the printed menu); the line under
   each name is translated here. Polite form everywhere (vous / usted / Sie / вы).
   ===================================================================== */
window.TZ_LANGS = [
  { k: 'it', n: 'Italiano', loc: 'it-IT' },
  { k: 'en', n: 'English', loc: 'en-GB' },
  { k: 'fr', n: 'Français', loc: 'fr-FR' },
  { k: 'es', n: 'Español', loc: 'es-ES' },
  { k: 'de', n: 'Deutsch', loc: 'de-DE' },
  { k: 'ru', n: 'Русский', loc: 'ru-RU' },
];

/* the order of every list below: [fr, es, de, ru] */
window.TZ_I18N = (() => {
  const L = ['fr', 'es', 'de', 'ru'];
  const pick = rows => Object.fromEntries(L.map((l, i) => [l, Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v[i]]))]));

  /* ---------- page texts ---------- */
  const txt = pick({
    tag: ['Une expérience gustative au cœur de Rome', 'Una experiencia de sabor en el corazón de Roma', 'Ein Genusserlebnis im Herzen Roms', 'Гастрономическое удовольствие в самом сердце Рима'],
    day: ['Jour', 'Día', 'Tag', 'День'],
    sunset: ['Coucher de soleil', 'Atardecer', 'Sonnenuntergang', 'Закат'],
    night: ['Nuit', 'Noche', 'Nacht', 'Ночь'],
    scroll: ['Faites défiler le menu', 'Deslice para ver el menú', 'Zum Menü scrollen', 'Листайте меню'],
    now: ['Heure de Rome', 'Hora en Roma', 'Uhrzeit in Rom', 'Время в Риме'],
    sunsetAt: ['coucher du soleil à', 'atardecer a las', 'Sonnenuntergang um', 'закат в'],
    glass: ['Verre', 'Copa', 'Glas', 'Бокал'],
    bottle: ['Bouteille', 'Botella', 'Flasche', 'Бутылка'],
    all: ['Tous à', 'Todos a', 'Alle zu', 'Все по'],
    interH: ['Une journée sur la terrasse', 'Un día en la terraza', 'Ein Tag auf der Terrasse', 'День на террасе'],
    interP: ['Continuez à faire défiler : du soleil de midi jusqu’aux étoiles.', 'Siga deslizando: del sol del mediodía a las estrellas.', 'Scrollen Sie weiter: von der Mittagssonne bis zu den Sternen.', 'Листайте дальше: от полуденного солнца до звёзд.'],
    salute: ['Santé !', '¡Salud!', 'Prost!', 'Ваше здоровье!'],
    cover: ['Service à table', 'Servicio de mesa', 'Tischservice', 'Обслуживание за столом'],
    perPerson: ['par personne', 'por persona', 'pro Person', 'с человека'],
    roomSvc: ['Supplément service en chambre', 'Suplemento por servicio de habitaciones', 'Zuschlag für den Zimmerservice', 'Доплата за обслуживание в номере'],
    room: ['Vous pouvez <b>tout mettre sur votre chambre</b> : la réception règle tout au check-out.',
           'Puede <b>cargarlo todo a su habitación</b>: la recepción lo liquida en el check-out.',
           'Sie können <b>alles auf Ihr Zimmer buchen lassen</b>: Die Rezeption rechnet beim Check-out ab.',
           'Всё можно <b>записать на ваш номер</b>: оплата на ресепшене при выезде.'],
    allergens: ['Allergies ou intolérances ? <b>Adressez-vous à notre personnel</b> avant de commander.',
                '¿Alergias o intolerancias? <b>Consulte a nuestro personal</b> antes de pedir.',
                'Allergien oder Unverträglichkeiten? <b>Fragen Sie bitte unser Personal</b>, bevor Sie bestellen.',
                'Аллергия или непереносимость? <b>Сообщите нашему персоналу</b> до заказа.'],
    hello: ['Bienvenue · Chambre', 'Bienvenidos · Habitación', 'Willkommen · Zimmer', 'Добро пожаловать · Номер'],
    hours: ['Horaires', 'Horario', 'Öffnungszeiten', 'Часы работы'],
    open: ['Rooftop ouvert', 'Rooftop abierto', 'Rooftop geöffnet', 'Руфтоп открыт'],
    allergens1: ['Allergènes', 'Alérgenos', 'Allergene', 'Аллергены'],
    alTitle: ['Les 14 allergènes', 'Los 14 alérgenos', 'Die 14 Allergene', '14 аллергенов'],
    alNote: ['Pour plus d’informations sur les ingrédients et les allergènes, adressez-vous à notre personnel.',
             'Para más información sobre ingredientes y alérgenos, consulte a nuestro personal.',
             'Weitere Informationen zu Zutaten und Allergenen erhalten Sie bei unserem Personal.',
             'Подробную информацию об ингредиентах и аллергенах вам предоставит наш персонал.'],
    stay: ['Votre séjour', 'Su estancia', 'Ihr Aufenthalt', 'Ваше пребывание'],
    menu: ['Menu', 'Menú', 'Speisekarte', 'Меню'],
    welcomeK: ['Bienvenue', 'Bienvenidos', 'Willkommen', 'Добро пожаловать'],
    welcomeH: ['Bienvenue à l’Hotel Concordia', 'Bienvenidos al Hotel Concordia', 'Willkommen im Hotel Concordia', 'Добро пожаловать в Hotel Concordia'],
    welcomeP: [
      ['Dans un élégant palais du XVIIIe siècle, à quelques pas de la place d’Espagne, nous vous accueillons au cœur du centre historique de Rome.',
       'Entre ruelles intemporelles et places emblématiques, vous êtes au point de départ idéal pour vous laisser enchanter par l’art, la beauté et la lumière unique de la Ville éternelle.',
       'Jour et nuit, nous sommes à votre disposition pour chacun de vos souhaits.'],
      ['En un elegante palacio del siglo XVIII, a pocos pasos de la Plaza de España, les damos la bienvenida al corazón del centro histórico de Roma.',
       'Entre callejuelas atemporales y plazas emblemáticas, se encuentran en el punto de partida perfecto para dejarse cautivar por el arte, la belleza y la luz única de la Ciudad Eterna.',
       'Para cualquier deseo, de día y de noche, estamos a su disposición.'],
      ['In einem eleganten Palazzo aus dem 18. Jahrhundert, nur wenige Schritte von der Spanischen Treppe entfernt, heißen wir Sie im Herzen der Altstadt Roms willkommen.',
       'Zwischen zeitlosen Gassen und berühmten Plätzen befinden Sie sich am perfekten Ausgangspunkt, um sich von der Kunst, der Schönheit und dem einzigartigen Licht der Ewigen Stadt verzaubern zu lassen.',
       'Für jeden Wunsch sind wir Tag und Nacht für Sie da.'],
      ['В элегантном палаццо XVIII века, в нескольких шагах от площади Испании, мы рады приветствовать вас в самом сердце исторического центра Рима.',
       'Среди старинных улочек и знаменитых площадей вы находитесь в идеальном месте, чтобы проникнуться искусством, красотой и неповторимым светом Вечного города.',
       'Мы в вашем распоряжении днём и ночью и с радостью выполним любую вашу просьбу.'],
    ],
    welcomeSign: ['L’équipe de l’Hotel Concordia', 'El equipo del Hotel Concordia', 'Das Team des Hotel Concordia', 'Команда Hotel Concordia'],
    copy: ['Copier', 'Copiar', 'Kopieren', 'Копировать'],
    copied: ['Copié ✓', 'Copiada ✓', 'Kopiert ✓', 'Скопировано ✓'],
    toMenu: ['Découvrir le menu du rooftop', 'Descubra el menú del rooftop', 'Entdecken Sie die Rooftop-Karte', 'Посмотреть меню руфтопа'],
    langLabel: ['Langue', 'Idioma', 'Sprache', 'Язык'],
  });

  /* ---------- menu section titles ---------- */
  const sec = pick({
    cocktail: ['Cocktails', 'Cócteles', 'Cocktails', 'Коктейли'],
    aperitivo: ['Aperitif Experience', 'Aperitif Experience', 'Aperitif Experience', 'Aperitif Experience'],
    pinsa: ['Nos pinsas', 'Nuestras pinsas', 'Unsere Pinsas', 'Наши пинсы'],
    primi: ['Premiers plats', 'Primeros platos', 'Erste Gänge', 'Первые блюда'],
    secondi: ['Plats principaux', 'Segundos platos', 'Hauptgerichte', 'Вторые блюда'],
    dolci: ['Desserts', 'Postres', 'Desserts', 'Десерты'],
    bianchi: ['Vins blancs', 'Vinos blancos', 'Weißweine', 'Белые вина'],
    rossi: ['Vins rouges', 'Vinos tintos', 'Rotweine', 'Красные вина'],
    bollicine: ['Vins effervescents', 'Espumosos', 'Schaumweine', 'Игристые вина'],
    champagne: ['Champagne', 'Champán', 'Champagner', 'Шампанское'],
    birra: ['Bières et spiritueux', 'Cervezas y destilados', 'Bier & Spirituosen', 'Пиво и крепкие напитки'],
    caffe: ['Cafés, thés et boissons fraîches', 'Café, té y refrescos', 'Kaffee, Tee & Softdrinks', 'Кофе, чай и безалкогольные напитки'],
  });
  const note = pick({
    pinsa: ['Levée de 72 heures', 'Fermentación de 72 horas', '72 Stunden Teigreife', 'Тесто созревает 72 часа'],
    primi: ['Cuisine ouverte de 17 h à 1 h', 'Cocina abierta de 17:00 a 01:00', 'Küche geöffnet von 17 bis 1 Uhr', 'Кухня открыта с 17:00 до 01:00'],
    champagne: ['Uniquement à la bouteille', 'Solo por botella', 'Nur flaschenweise', 'Только бутылками'],
  });
  const feat = pick({
    per: ['par personne', 'por persona', 'pro Person', 'с человека'],
    sub: ['Notre apéritif', 'Nuestro aperitivo', 'Unser Aperitif', 'Наш аперитив'],
    q: ['Plus qu’un apéritif, moins qu’un dîner…', 'Más que un aperitivo, menos que una cena…', 'Mehr als ein Aperitif, weniger als ein Abendessen …', 'Больше, чем аперитив, но меньше, чем ужин…'],
    d: ['Nous accompagnons votre boisson de spécialités maison typiques !', '¡Acompañamos su bebida con productos típicos caseros!', 'Zu Ihrem Drink servieren wir typische hausgemachte Spezialitäten!', 'К вашему напитку мы подадим традиционные домашние закуски!'],
  });

  /* ---------- the line under each dish (key = the Italian name in index.html) ---------- */
  const items = pick({
    'Pinsa con olio, sale e rosmarino': ['Pinsa à l’huile d’olive, sel et romarin', 'Pinsa con aceite de oliva, sal y romero', 'Pinsa mit Olivenöl, Salz und Rosmarin', 'Пинса с оливковым маслом, солью и розмарином'],
    'Pinsa con mortadella, stracciatella e granella di pistacchio': ['Pinsa à la mortadelle, stracciatella et éclats de pistache', 'Pinsa con mortadela, stracciatella y pistacho troceado', 'Pinsa mit Mortadella, Stracciatella und gehackten Pistazien', 'Пинса с мортаделлой, страчателлой и дроблёными фисташками'],
    'Pinsa con prosciutto cotto e formaggio': ['Pinsa au jambon blanc et fromage', 'Pinsa con jamón cocido y queso', 'Pinsa mit Kochschinken und Käse', 'Пинса с варёной ветчиной и сыром'],
    'Pinsa con speck e scamorza affumicata': ['Pinsa au speck et scamorza fumée', 'Pinsa con speck y scamorza ahumada', 'Pinsa mit Speck und geräuchertem Scamorza', 'Пинса со шпеком и копчёной скаморцей'],
    'Pinsa con bresaola, rucola e grana': ['Pinsa à la bresaola, roquette et grana', 'Pinsa con bresaola, rúcula y queso grana', 'Pinsa mit Bresaola, Rucola und Grana', 'Пинса с брезаолой, руколой и сыром грана'],
    'Pinsa tricolore con ovoline di mozzarella, pomodorini e crema di pesto genovese': ['Pinsa tricolore aux mini-mozzarellas, tomates cerises et crème de pesto génois', 'Pinsa tricolor con mini mozzarellas, tomates cherry y crema de pesto genovés', 'Pinsa Tricolore mit Mini-Mozzarella, Kirschtomaten und Genueser Pestocreme', 'Пинса «Триколоре» с мини-моцареллой, томатами черри и кремом из песто по-генуэзски'],
    'Spaghetti al pomodoro': ['Spaghetti à la sauce tomate', 'Espaguetis con salsa de tomate', 'Spaghetti mit Tomatensauce', 'Спагетти с томатным соусом'],
    'Pasta fatta in casa al pomodoro con speck e funghi': ['Pâtes maison à la sauce tomate, speck et champignons', 'Pasta casera con salsa de tomate, speck y setas', 'Hausgemachte Pasta mit Tomatensauce, Speck und Pilzen', 'Домашняя паста в томатном соусе со шпеком и грибами'],
    'Zuppa di cereali e legumi': ['Soupe de céréales et de légumineuses', 'Sopa de cereales y legumbres', 'Suppe aus Getreide und Hülsenfrüchten', 'Суп из злаков и бобовых'],
    'Spaghetti alla carbonara': ['Spaghetti à la carbonara', 'Espaguetis a la carbonara', 'Spaghetti Carbonara', 'Спагетти карбонара'],
    'Risotto ai funghi porcini': ['Risotto aux cèpes', 'Risotto de boletus', 'Risotto mit Steinpilzen', 'Ризотто с белыми грибами'],
    'Ravioli ripieni di ricotta e spinaci con datterino e basilico': ['Raviolis farcis à la ricotta et aux épinards, tomates datterini et basilic', 'Raviolis rellenos de ricotta y espinacas con tomate datterino y albahaca', 'Ravioli mit Ricotta-Spinat-Füllung, Datteltomaten und Basilikum', 'Равиоли с рикоттой и шпинатом, томатами даттерини и базиликом'],
    'Piatto del giorno': ['Plat du jour · demandez à notre personnel', 'Plato del día · pregunte a nuestro personal', 'Tagesgericht · fragen Sie unser Personal', 'Блюдо дня · уточните у персонала'],
    'Polpette al sugo con pomodori e piselli': ['Boulettes de viande à la sauce tomate, tomates et petits pois', 'Albóndigas en salsa de tomate con tomates y guisantes', 'Fleischbällchen in Tomatensauce mit Tomaten und Erbsen', 'Тефтели в томатном соусе с помидорами и зелёным горошком'],
    'Filetto di pollo con funghi e patate': ['Filet de poulet aux champignons et pommes de terre', 'Filete de pollo con setas y patatas', 'Hähnchenfilet mit Pilzen und Kartoffeln', 'Куриное филе с грибами и картофелем'],
    'Cotoletta di pollo con patate a spicchi': ['Escalope de poulet panée et pommes de terre en quartiers', 'Pollo empanado con patatas gajo', 'Paniertes Hähnchenschnitzel mit Kartoffelspalten', 'Куриная котлета в панировке с картофельными дольками'],
    'Soufflé dal cuore caldo al cioccolato o al pistacchio': ['Soufflé au cœur coulant, chocolat ou pistache', 'Soufflé con corazón fundido de chocolate o pistacho', 'Soufflé mit flüssigem Kern, Schokolade oder Pistazie', 'Суфле с жидкой начинкой: шоколад или фисташка'],
    'Tiramisù': ['', '', '', 'Тирамису'],
    'Birra Peroni': ['Bière', 'Cerveza', 'Bier', 'Пиво'],
    'Birra Ichnusa 0,5 L': ['Bière', 'Cerveza', 'Bier', 'Пиво'],
    'Caffè espresso': ['Expresso', 'Café expreso', 'Espresso', 'Эспрессо'],
    'Caffè decaffeinato': ['Café décaféiné', 'Café descafeinado', 'Entkoffeinierter Kaffee', 'Кофе без кофеина'],
    'Orzo / Ginseng': ['Café d’orge / café au ginseng', 'Café de cebada / café con ginseng', 'Gerstenkaffee / Ginseng-Kaffee', 'Ячменный кофе / кофе с женьшенем'],
    'Caffè americano': ['Café allongé (americano)', 'Café americano', 'Verlängerter Espresso (Americano)', 'Американо'],
    'Tè (verde, nero, Earl Grey)': ['Thé (vert, noir, Earl Grey)', 'Té (verde, negro, Earl Grey)', 'Tee (grün, schwarz, Earl Grey)', 'Чай (зелёный, чёрный, Earl Grey)'],
    'Cioccolata calda': ['Chocolat chaud', 'Chocolate caliente', 'Heiße Schokolade', 'Горячий шоколад'],
    'Spremuta d’arancia': ['Jus d’orange pressé', 'Zumo de naranja natural', 'Frisch gepresster Orangensaft', 'Свежевыжатый апельсиновый сок'],
    'Acqua minerale 0,50 l': ['Eau minérale', 'Agua mineral', 'Mineralwasser', 'Минеральная вода'],
    'Schweppes tonica': ['Tonic', 'Tónica', 'Tonic Water', 'Тоник'],
  });

  /* ---------- the 14 allergens (official EU names, Reg. 1169/2011), numbered 1–14 as on the hotel's sheet ---------- */
  const al = {
    fr: ['Arachides', 'Fruits à coque', 'Lait', 'Mollusques', 'Poissons', 'Sésame', 'Soja', 'Crustacés', 'Gluten', 'Lupin', 'Moutarde', 'Céleri', 'Sulfites', 'Œufs'],
    es: ['Cacahuetes', 'Frutos de cáscara', 'Leche', 'Moluscos', 'Pescado', 'Sésamo', 'Soja', 'Crustáceos', 'Gluten', 'Altramuces', 'Mostaza', 'Apio', 'Sulfitos', 'Huevos'],
    de: ['Erdnüsse', 'Schalenfrüchte', 'Milch', 'Weichtiere', 'Fisch', 'Sesam', 'Soja', 'Krebstiere', 'Gluten', 'Lupinen', 'Senf', 'Sellerie', 'Sulfite', 'Eier'],
    ru: ['Арахис', 'Орехи', 'Молоко', 'Моллюски', 'Рыба', 'Кунжут', 'Соя', 'Ракообразные', 'Глютен', 'Люпин', 'Горчица', 'Сельдерей', 'Сульфиты', 'Яйца'],
  };

  /* ---------- the guest's stay ---------- */
  const stay = pick({
    reception: [['Réception', 'Composez le <b>9</b> · 24 h/24'], ['Recepción', 'Marque el <b>9</b> · 24 horas'], ['Rezeption', 'Durchwahl <b>9</b> · rund um die Uhr'], ['Ресепшен', 'Наберите <b>9</b> · круглосуточно']],
    breakfast: [['Petit-déjeuner', '<b>7 h 30 – 11 h</b> · Niveau −1'], ['Desayuno', '<b>07:30 – 11:00</b> · Planta −1'], ['Frühstück', '<b>7:30 – 11:00 Uhr</b> · Etage −1'], ['Завтрак', '<b>07:30 – 11:00</b> · этаж −1']],
    wifi1: [['Wi-Fi Concordia', 'Mot de passe'], ['Wi-Fi Concordia', 'Contraseña'], ['WLAN Concordia', 'Passwort'], ['Wi-Fi Concordia', 'Пароль']],
    wifi2: [['Wi-Fi Dependance', 'Réseau <b>Hotel La Fenice</b> · Mot de passe'], ['Wi-Fi Dependance', 'Red <b>Hotel La Fenice</b> · Contraseña'], ['WLAN Dependance', 'Netzwerk <b>Hotel La Fenice</b> · Passwort'], ['Wi-Fi Dependance', 'Сеть <b>Hotel La Fenice</b> · Пароль']],
    checkout: [['Check-out', 'Avant <b>11 h 30</b>'], ['Check-out', 'Hasta las <b>11:30</b>'], ['Check-out', 'Bis <b>11:30 Uhr</b>'], ['Выезд', 'До <b>11:30</b>']],
  });

  return Object.fromEntries(L.map(l => [l, { txt: txt[l], sec: sec[l], note: note[l], feat: feat[l], items: items[l], al: al[l], stay: stay[l] }]));
})();
