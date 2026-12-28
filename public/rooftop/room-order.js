/* =====================================================================
   IN-ROOM DINING — the guest orders from the QR menu, the order goes to
   the waiters (loud alarm), the waiter confirms, reception charges it to
   the room at check-out.  Open only in the kitchen hours (set in the
   database: settings → room_hours, now 17:00 – 01:00, Rome time).

   PHOTOS: put a real photo of a dish in  media/dishes/<id>.jpg  and add its
   id here (the id is the dish code in Owner → Menu & prices).
   Only real photos of our own dishes: no photos from the internet.
   ===================================================================== */
const PHOTOS = [
  // 'carbonara', 'tiramisu', ...
];

(() => {
  const CFG = window.ROOM_CFG;
  if (!CFG || !CFG.url || !CFG.key) return;   // not set up: the menu stays as it is
  const API = CFG.url.replace(/\/+$/, '') + '/rest/v1/rpc/';
  const HAS_PHOTO = new Set(PHOTOS);
  // new Supabase keys (sb_publishable_…) go only in "apikey"; the old anon keys (eyJ…) also as Bearer
  const HEADERS = { apikey: CFG.key, 'Content-Type': 'application/json', ...(CFG.key.startsWith('eyJ') ? { Authorization: 'Bearer ' + CFG.key } : {}) };

  const SECS = [
    ['giorno', 'Piatto del giorno', 'Dish of the day'], ['primi', 'Primi piatti', 'First courses'], ['secondi', 'Secondi piatti', 'Main courses'],
    ['pinsa', 'Pinsa Romana', 'Roman pinsa'], ['dolci', 'Dolci', 'Desserts'], ['aperitivo', 'Aperitivo', 'Aperitif'],
    ['cocktail', 'Cocktails', 'Cocktails'], ['vino', 'Vino e birra', 'Wine & beer'], ['champagne', 'Champagne', 'Champagne'],
    ['bibite', 'Bibite', 'Soft drinks'], ['caffe', 'Caffetteria', 'Coffee & tea'], ['liquori', 'Amari e distillati', 'Spirits'],
  ];
  const BLD = { HCO: 'Hotel Concordia', DEP: 'Private Dependance' };

  const TX = {
    it: {
      ctaLock: 'La cucina apre alle {f} 😊', cta: 'Ordina in camera', ctaSub: 'Room service · {h}', ctaClosed: 'In camera dalle {f}', title: 'In-Room Dining',
      intro: 'Scegli dalla nostra cucina: te lo portiamo in camera.', closedH: 'La cucina ora è chiusa',
      closedP: 'Il servizio in camera è disponibile ogni giorno dalle {f} alle {t}. Ti aspettiamo!', soldOut: 'Esaurito',
      add: 'Aggiungi', view: 'Il tuo ordine', items: '{n} articoli', item1: '1 articolo', back: 'Menu', yourOrder: 'Il tuo ordine',
      sub: 'Subtotale', fee: 'Servizio in camera', total: 'Totale', nb: '<b>N.B.</b> Tutti i costi vengono <b>addebitati sulla tua camera</b>. Paghi comodamente al <b>check-out</b>.',
      room: 'Numero camera', bld: 'Dove alloggi?', name: 'Cognome (facoltativo)', e_bad_bld: 'Scegli Hotel Concordia o Dependance.', phone: '',
      warnH: 'Prima di inviare', warn: 'Il tuo ordine arriva <b>subito in cucina</b> e viene <b>addebitato sulla camera {room}</b>. Invia solo se vuoi davvero ordinare. Hai inviato per errore o per scherzo? <b>Chiama subito la reception</b>, altrimenti l’ordine ti verrà addebitato. L’hotel non è responsabile per gli ordini inviati per scherzo.', agree: 'Ho capito: voglio ordinare davvero', e_agree: 'Conferma che vuoi ordinare davvero (spunta la casella).', guest: 'Ospite', note: 'Note per la cucina (allergie, senza…)',
      send: 'Invia l’ordine · {t}', sending: 'Invio…', dishNote: 'Nota', remove: 'Togli',
      waitH: 'Ordine inviato', waitP: 'Aspetta un momento: un nostro cameriere sta confermando il tuo ordine.',
      slowP: 'Ci vuole più del solito? Chiama la reception dal telefono della camera.',
      okH: 'Confermato ✓', okP: 'Il tuo ordine è in preparazione e arriva in camera {room}. Buon appetito!',
      noH: 'Non possiamo prepararlo', noP: 'Ci dispiace. Chiama la reception dal telefono della camera.', again: 'Nuovo ordine', close: 'Chiudi',
      e_closed: 'La cucina ora è chiusa: il servizio in camera è dalle {f} alle {t}.', e_bad_room: 'Scrivi il numero della camera.', e_bad_name: 'Scrivi il tuo cognome.',
      e_empty: 'Il carrello è vuoto.', e_wait: 'Hai già un ordine in attesa di conferma. Aspetta un momento o chiama la reception.',
      e_busy: 'In questo momento abbiamo molti ordini: riprova tra qualche minuto.', e_sold_out: 'Purtroppo «{x}» è appena finito: toglilo dal carrello.',
      e_off: 'Il servizio in camera non è ancora attivo.', e_gone: 'Un piatto non è più disponibile: aggiorna il menu.', e_net: 'Connessione assente. Riprova.', e_too_many: 'Troppi articoli in un ordine.',
      cartEmpty: 'Il carrello è vuoto: aggiungi qualcosa dal menu.', photosSoon: '',
      at: 'Inviato alle {t}', ref: 'Ordine n.',
      etaL: 'Arrivo previsto', etaAt: 'verso le {t}', etaMin: 'tra circa {n} min', etaSoon: 'Sta arrivando', st1: 'Confermato', st2: 'In cucina', st3: 'In arrivo', st4: 'Alla tua porta',
      trkP: 'Il cameriere lo porta in camera {room}.', doneH: 'Buon appetito!', doneP: 'Speriamo che ti piaccia. Serve altro? Chiama la reception o fai un nuovo ordine.',
    },
    en: {
      ctaLock: 'Kitchen opens at {f} 😊', cta: 'Order to your room', ctaSub: 'Room service · {h}', ctaClosed: 'Room service from {f}', title: 'In-Room Dining',
      intro: 'Choose from our kitchen: we bring it to your room.', closedH: 'The kitchen is closed now',
      closedP: 'Room service is available every day from {f} to {t}. See you later!', soldOut: 'Sold out',
      add: 'Add', view: 'Your order', items: '{n} items', item1: '1 item', back: 'Menu', yourOrder: 'Your order',
      sub: 'Subtotal', fee: 'Room service', total: 'Total', nb: '<b>Please note:</b> all costs are <b>charged to your room</b>. You pay at <b>check-out</b>.',
      room: 'Room number', bld: 'Where are you staying?', name: 'Surname (optional)', e_bad_bld: 'Choose Hotel Concordia or Dependance.', phone: '',
      warnH: 'Before you send', warn: 'Your order goes <b>straight to the kitchen</b> and is <b>charged to room {room}</b>. Only send it if you really want to order. Sent it by mistake or as a joke? <b>Call reception immediately</b>, otherwise the order will be charged to you. The hotel is not responsible for orders sent as a joke.', agree: 'I understand: I really want to order', e_agree: 'Please confirm you really want to order (tick the box).', guest: 'Guest', note: 'Notes for the kitchen (allergies, no…)',
      send: 'Send order · {t}', sending: 'Sending…', dishNote: 'Note', remove: 'Remove',
      waitH: 'Order sent', waitP: 'One moment please: one of our waiters is confirming your order.',
      slowP: 'Taking longer than usual? Please call reception from your room phone.',
      okH: 'Confirmed ✓', okP: 'Your order is being prepared and is coming to room {room}. Enjoy your meal!',
      noH: 'We cannot prepare it', noP: 'We are sorry. Please call reception from your room phone.', again: 'New order', close: 'Close',
      e_closed: 'The kitchen is closed now: room service is from {f} to {t}.', e_bad_room: 'Please write your room number.', e_bad_name: 'Please write your surname.',
      e_empty: 'Your order is empty.', e_wait: 'You already have an order waiting for confirmation. Please wait a moment or call reception.',
      e_busy: 'We have many orders right now: please try again in a few minutes.', e_sold_out: 'Sorry, «{x}» just sold out: please remove it.',
      e_off: 'Room service is not available yet.', e_gone: 'A dish is no longer available: please refresh the menu.', e_net: 'No connection. Please try again.', e_too_many: 'Too many items in one order.',
      cartEmpty: 'Your order is empty: add something from the menu.', photosSoon: '',
      at: 'Sent at {t}', ref: 'Order no.',
      etaL: 'Estimated arrival', etaAt: 'around {t}', etaMin: 'in about {n} min', etaSoon: 'Arriving any minute', st1: 'Confirmed', st2: 'In the kitchen', st3: 'On the way', st4: 'At your door',
      trkP: 'Your waiter is bringing it to room {room}.', doneH: 'Enjoy your meal!', doneP: 'We hope you enjoy it. Need anything else? Call reception or place a new order.',
    },
  };

  /* ---------- French, Spanish, German, Russian (polite form). Missing words fall back to English. ---------- */
  const XL = ['fr', 'es', 'de', 'ru'];
  const pickX = rows => Object.fromEntries(XL.map((l, i) => [l, Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v[i]]))]));
  const TX4 = pickX({
    ctaLock: ['La cuisine ouvre à {f} 😊', 'La cocina abre a las {f} 😊', 'Die Küche öffnet um {f} Uhr 😊', 'Кухня открывается в {f} 😊'],
    cta: ['Commander en chambre', 'Pedir a la habitación', 'Aufs Zimmer bestellen', 'Заказ в номер'],
    ctaSub: ['Service en chambre · {h}', 'Servicio de habitaciones · {h}', 'Zimmerservice · {h}', 'Обслуживание в номере · {h}'],
    ctaClosed: ['Service en chambre dès {f}', 'Servicio de habitaciones desde las {f}', 'Zimmerservice ab {f} Uhr', 'Обслуживание в номере с {f}'],
    intro: ['Choisissez parmi les plats de notre cuisine : nous vous les apportons en chambre.', 'Elija entre los platos de nuestra cocina: se los llevamos a la habitación.', 'Wählen Sie aus unserer Küche: Wir bringen es Ihnen aufs Zimmer.', 'Выберите блюда нашей кухни — мы доставим их в ваш номер.'],
    closedH: ['La cuisine est fermée pour le moment', 'La cocina está cerrada en este momento', 'Die Küche ist jetzt geschlossen', 'Кухня сейчас закрыта'],
    closedP: ['Le service en chambre est disponible tous les jours de {f} à {t}. À tout à l’heure !', 'El servicio de habitaciones está disponible todos los días de {f} a {t}. ¡Hasta luego!', 'Der Zimmerservice ist täglich von {f} bis {t} Uhr für Sie da. Bis später!', 'Обслуживание в номере работает ежедневно с {f} до {t}. Ждём вас!'],
    soldOut: ['Épuisé', 'Agotado', 'Ausverkauft', 'Нет в наличии'],
    add: ['Ajouter', 'Añadir', 'Hinzufügen', 'Добавить'],
    view: ['Votre commande', 'Su pedido', 'Ihre Bestellung', 'Ваш заказ'],
    items: ['{n} articles', '{n} artículos', '{n} Artikel', 'Позиций: {n}'],
    item1: ['1 article', '1 artículo', '1 Artikel', 'Позиций: 1'],
    back: ['Menu', 'Menú', 'Menü', 'Меню'],
    yourOrder: ['Votre commande', 'Su pedido', 'Ihre Bestellung', 'Ваш заказ'],
    sub: ['Sous-total', 'Subtotal', 'Zwischensumme', 'Промежуточный итог'],
    fee: ['Service en chambre', 'Servicio de habitaciones', 'Zimmerservice', 'Обслуживание в номере'],
    total: ['Total', 'Total', 'Gesamt', 'Итого'],
    nb: ['<b>À noter :</b> tous les frais sont <b>portés sur votre chambre</b>. Vous réglez au <b>check-out</b>.',
         '<b>Nota:</b> todos los gastos se <b>cargan a su habitación</b>. Se paga en el <b>check-out</b>.',
         '<b>Hinweis:</b> Alle Kosten werden <b>auf Ihr Zimmer gebucht</b>. Sie bezahlen beim <b>Check-out</b>.',
         '<b>Обратите внимание:</b> вся стоимость <b>записывается на ваш номер</b>. Оплата — при <b>выезде</b>.'],
    room: ['Numéro de chambre', 'Número de habitación', 'Zimmernummer', 'Номер комнаты'],
    bld: ['Où séjournez-vous ?', '¿Dónde se aloja?', 'Wo wohnen Sie?', 'Где вы проживаете?'],
    name: ['Nom (facultatif)', 'Apellido (opcional)', 'Nachname (optional)', 'Фамилия (необязательно)'],
    e_bad_bld: ['Choisissez Hotel Concordia ou Dependance.', 'Elija Hotel Concordia o Dependance.', 'Wählen Sie Hotel Concordia oder Dependance.', 'Выберите Hotel Concordia или Dependance.'],
    warnH: ['Avant d’envoyer', 'Antes de enviar', 'Bevor Sie senden', 'Перед отправкой'],
    warn: ['Votre commande part <b>directement en cuisine</b> et sera <b>facturée sur la chambre {room}</b>. Envoyez-la uniquement si vous souhaitez vraiment commander. Envoyée par erreur ou pour plaisanter ? <b>Appelez immédiatement la réception</b>, sinon la commande vous sera facturée. L’hôtel n’est pas responsable des commandes envoyées pour plaisanter.',
           'Su pedido llega <b>directamente a la cocina</b> y se <b>carga a la habitación {room}</b>. Envíelo solo si de verdad quiere pedir. ¿Lo ha enviado por error o en broma? <b>Llame de inmediato a la recepción</b>; de lo contrario, se le cobrará el pedido. El hotel no se hace responsable de los pedidos enviados en broma.',
           'Ihre Bestellung geht <b>direkt in die Küche</b> und wird <b>auf Zimmer {room} gebucht</b>. Senden Sie sie nur, wenn Sie wirklich bestellen möchten. Aus Versehen oder zum Spaß gesendet? <b>Rufen Sie sofort die Rezeption an</b>, sonst wird Ihnen die Bestellung berechnet. Das Hotel übernimmt keine Verantwortung für Bestellungen, die zum Spaß gesendet wurden.',
           'Ваш заказ поступит <b>сразу на кухню</b>, а его стоимость будет <b>записана на номер {room}</b>. Отправляйте заказ, только если действительно хотите его сделать. Отправили по ошибке или в шутку? <b>Немедленно позвоните на ресепшен</b>, иначе заказ будет оплачен вами. Отель не несёт ответственности за заказы, отправленные в шутку.'],
    agree: ['J’ai compris : je veux vraiment commander', 'Entendido: quiero hacer el pedido de verdad', 'Verstanden: Ich möchte wirklich bestellen', 'Понятно: я действительно хочу сделать заказ'],
    e_agree: ['Confirmez que vous voulez vraiment commander (cochez la case).', 'Confirme que de verdad quiere pedir (marque la casilla).', 'Bitte bestätigen Sie, dass Sie wirklich bestellen möchten (Kästchen ankreuzen).', 'Подтвердите, что действительно хотите сделать заказ (поставьте галочку).'],
    note: ['Remarques pour la cuisine (allergies, sans…)', 'Notas para la cocina (alergias, sin…)', 'Hinweise für die Küche (Allergien, ohne …)', 'Пожелания для кухни (аллергии, без…)'],
    send: ['Envoyer la commande · {t}', 'Enviar pedido · {t}', 'Bestellung senden · {t}', 'Отправить заказ · {t}'],
    sending: ['Envoi…', 'Enviando…', 'Wird gesendet …', 'Отправка…'],
    dishNote: ['Remarque', 'Nota', 'Hinweis', 'Пожелание'],
    remove: ['Retirer', 'Quitar', 'Entfernen', 'Убрать'],
    waitH: ['Commande envoyée', 'Pedido enviado', 'Bestellung gesendet', 'Заказ отправлен'],
    waitP: ['Un instant, s’il vous plaît : l’un de nos serveurs confirme votre commande.', 'Un momento, por favor: uno de nuestros camareros está confirmando su pedido.', 'Einen Moment bitte: Einer unserer Kellner bestätigt gerade Ihre Bestellung.', 'Минутку: наш официант подтверждает ваш заказ.'],
    slowP: ['Cela prend plus de temps que d’habitude ? Appelez la réception depuis le téléphone de votre chambre.', '¿Tarda más de lo habitual? Llame a la recepción desde el teléfono de su habitación.', 'Dauert es länger als üblich? Rufen Sie bitte vom Zimmertelefon die Rezeption an.', 'Дольше обычного? Позвоните на ресепшен с телефона в номере.'],
    okH: ['Confirmée ✓', 'Confirmado ✓', 'Bestätigt ✓', 'Подтверждено ✓'],
    okP: ['Votre commande est en préparation et arrive en chambre {room}. Bon appétit !', 'Su pedido se está preparando y llegará a la habitación {room}. ¡Buen provecho!', 'Ihre Bestellung wird zubereitet und kommt auf Zimmer {room}. Guten Appetit!', 'Ваш заказ готовится и будет доставлен в номер {room}. Приятного аппетита!'],
    noH: ['Nous ne pouvons pas la préparer', 'No podemos prepararlo', 'Wir können sie leider nicht zubereiten', 'К сожалению, мы не можем его приготовить'],
    noP: ['Nous sommes désolés. Appelez la réception depuis le téléphone de votre chambre.', 'Lo sentimos. Llame a la recepción desde el teléfono de su habitación.', 'Es tut uns leid. Bitte rufen Sie vom Zimmertelefon die Rezeption an.', 'Приносим извинения. Позвоните, пожалуйста, на ресепшен с телефона в номере.'],
    again: ['Nouvelle commande', 'Nuevo pedido', 'Neue Bestellung', 'Новый заказ'],
    close: ['Fermer', 'Cerrar', 'Schließen', 'Закрыть'],
    e_closed: ['La cuisine est fermée : le service en chambre est assuré de {f} à {t}.', 'La cocina está cerrada: el servicio de habitaciones es de {f} a {t}.', 'Die Küche ist geschlossen: Zimmerservice gibt es von {f} bis {t} Uhr.', 'Кухня закрыта: обслуживание в номере работает с {f} до {t}.'],
    e_bad_room: ['Indiquez votre numéro de chambre.', 'Escriba su número de habitación.', 'Bitte geben Sie Ihre Zimmernummer ein.', 'Укажите номер вашей комнаты.'],
    e_bad_name: ['Indiquez votre nom.', 'Escriba su apellido.', 'Bitte geben Sie Ihren Nachnamen ein.', 'Укажите вашу фамилию.'],
    e_empty: ['Votre commande est vide.', 'Su pedido está vacío.', 'Ihre Bestellung ist leer.', 'Ваш заказ пуст.'],
    e_wait: ['Vous avez déjà une commande en attente de confirmation. Patientez un instant ou appelez la réception.', 'Ya tiene un pedido pendiente de confirmación. Espere un momento o llame a la recepción.', 'Sie haben bereits eine Bestellung, die auf Bestätigung wartet. Bitte warten Sie einen Moment oder rufen Sie die Rezeption an.', 'У вас уже есть заказ, ожидающий подтверждения. Подождите немного или позвоните на ресепшен.'],
    e_busy: ['Nous avons beaucoup de commandes en ce moment : réessayez dans quelques minutes.', 'En este momento tenemos muchos pedidos: inténtelo de nuevo en unos minutos.', 'Gerade gehen sehr viele Bestellungen ein: Bitte versuchen Sie es in ein paar Minuten erneut.', 'Сейчас у нас много заказов: попробуйте снова через несколько минут.'],
    e_sold_out: ['Désolés, « {x} » vient d’être épuisé : veuillez le retirer.', 'Lo sentimos, «{x}» se acaba de agotar: quítelo del pedido.', 'Leider ist „{x}“ gerade ausverkauft: Bitte entfernen Sie es.', 'К сожалению, «{x}» только что закончилось: уберите это из заказа.'],
    e_off: ['Le service en chambre n’est pas encore disponible.', 'El servicio de habitaciones aún no está disponible.', 'Der Zimmerservice ist noch nicht verfügbar.', 'Обслуживание в номере пока недоступно.'],
    e_gone: ['Un plat n’est plus disponible : actualisez le menu.', 'Un plato ya no está disponible: actualice el menú.', 'Ein Gericht ist nicht mehr verfügbar: Bitte laden Sie das Menü neu.', 'Одно из блюд больше недоступно: обновите меню.'],
    e_net: ['Pas de connexion. Veuillez réessayer.', 'Sin conexión. Inténtelo de nuevo.', 'Keine Verbindung. Bitte versuchen Sie es erneut.', 'Нет соединения. Попробуйте ещё раз.'],
    e_too_many: ['Trop d’articles dans une seule commande.', 'Demasiados artículos en un solo pedido.', 'Zu viele Artikel in einer Bestellung.', 'Слишком много позиций в одном заказе.'],
    cartEmpty: ['Votre commande est vide : ajoutez quelque chose depuis le menu.', 'Su pedido está vacío: añada algo del menú.', 'Ihre Bestellung ist leer: Fügen Sie etwas aus dem Menü hinzu.', 'Ваш заказ пуст: добавьте что-нибудь из меню.'],
    at: ['Envoyée à {t}', 'Enviado a las {t}', 'Gesendet um {t} Uhr', 'Отправлено в {t}'],
    ref: ['Commande n°', 'Pedido n.º', 'Bestellung Nr.', 'Заказ №'],
    etaL: ['Arrivée prévue', 'Llegada prevista', 'Voraussichtliche Ankunft', 'Ожидаемое время доставки'],
    etaAt: ['vers {t}', 'hacia las {t}', 'gegen {t} Uhr', 'около {t}'],
    etaMin: ['dans environ {n} min', 'en unos {n} min', 'in etwa {n} Min.', 'примерно через {n} мин'],
    etaSoon: ['Arrive d’un instant à l’autre', 'Está a punto de llegar', 'Gleich bei Ihnen', 'Вот-вот будет у вас'],
    st1: ['Confirmée', 'Confirmado', 'Bestätigt', 'Подтверждён'],
    st2: ['En cuisine', 'En la cocina', 'In der Küche', 'Готовится'],
    st3: ['En route', 'En camino', 'Unterwegs', 'В пути'],
    st4: ['À votre porte', 'En su puerta', 'An Ihrer Tür', 'У вашей двери'],
    trkP: ['Votre serveur l’apporte en chambre {room}.', 'Su camarero se lo lleva a la habitación {room}.', 'Ihr Kellner bringt es auf Zimmer {room}.', 'Официант доставит заказ в номер {room}.'],
    doneH: ['Bon appétit !', '¡Buen provecho!', 'Guten Appetit!', 'Приятного аппетита!'],
    doneP: ['Nous espérons que tout vous plaira. Besoin d’autre chose ? Appelez la réception ou passez une nouvelle commande.', 'Esperamos que lo disfrute. ¿Necesita algo más? Llame a la recepción o haga un nuevo pedido.', 'Wir wünschen Ihnen guten Genuss. Brauchen Sie noch etwas? Rufen Sie die Rezeption an oder bestellen Sie erneut.', 'Надеемся, вам понравится. Нужно что-то ещё? Позвоните на ресепшен или сделайте новый заказ.'],
  });
  for (const l of XL) TX[l] = { ...TX.en, ...TX4[l], guest: 'Guest' };
  const SEC4 = pickX({
    giorno: ['Plat du jour', 'Plato del día', 'Tagesgericht', 'Блюдо дня'],
    primi: ['Premiers plats', 'Primeros platos', 'Erste Gänge', 'Первые блюда'],
    secondi: ['Plats principaux', 'Segundos platos', 'Hauptgerichte', 'Вторые блюда'],
    pinsa: ['Pinsa romaine', 'Pinsa romana', 'Römische Pinsa', 'Римская пинса'],
    dolci: ['Desserts', 'Postres', 'Desserts', 'Десерты'],
    aperitivo: ['Apéritif', 'Aperitivo', 'Aperitif', 'Аперитив'],
    cocktail: ['Cocktails', 'Cócteles', 'Cocktails', 'Коктейли'],
    vino: ['Vins et bières', 'Vino y cerveza', 'Wein & Bier', 'Вино и пиво'],
    champagne: ['Champagne', 'Champán', 'Champagner', 'Шампанское'],
    bibite: ['Boissons fraîches', 'Refrescos', 'Erfrischungsgetränke', 'Безалкогольные напитки'],
    caffe: ['Cafés et thés', 'Café y té', 'Kaffee & Tee', 'Кофе и чай'],
    liquori: ['Liqueurs et spiritueux', 'Licores y destilados', 'Liköre & Spirituosen', 'Ликёры и крепкие напитки'],
  });
  // the line under each dish, by its English line in the menu ('' = nothing under the Italian name)
  const DISH4 = pickX({
    'Per person · drink + typical homemade products': ['Par personne · boisson + spécialités maison', 'Por persona · bebida + productos típicos caseros', 'Pro Person · Getränk + hausgemachte Spezialitäten', 'На человека · напиток + домашние закуски'],
    'Orange juice': ['Jus d’orange pressé', 'Zumo de naranja natural', 'Frisch gepresster Orangensaft', 'Свежевыжатый апельсиновый сок'],
    'Mineral water': ['Eau minérale', 'Agua mineral', 'Mineralwasser', 'Минеральная вода'],
    'Coke': ['', '', '', ''], 'Coke Zero': ['', '', '', ''],
    'Tonic water': ['Tonic', 'Tónica', 'Tonic Water', 'Тоник'],
    'Espresso': ['Expresso', 'Café expreso', 'Espresso', 'Эспрессо'],
    'Decaffeinated coffee': ['Café décaféiné', 'Café descafeinado', 'Entkoffeinierter Kaffee', 'Кофе без кофеина'],
    'Barley coffee': ['Café d’orge', 'Café de cebada', 'Gerstenkaffee', 'Ячменный кофе'],
    'Ginseng coffee': ['Café au ginseng', 'Café con ginseng', 'Ginseng-Kaffee', 'Кофе с женьшенем'],
    'American coffee': ['Café allongé (americano)', 'Café americano', 'Verlängerter Espresso (Americano)', 'Американо'],
    'Green tea': ['Thé vert', 'Té verde', 'Grüner Tee', 'Зелёный чай'],
    'Black tea': ['Thé noir', 'Té negro', 'Schwarzer Tee', 'Чёрный чай'],
    'Earl Grey tea': ['Thé Earl Grey', 'Té Earl Grey', 'Earl-Grey-Tee', 'Чай Earl Grey'],
    'Hot chocolate': ['Chocolat chaud', 'Chocolate caliente', 'Heiße Schokolade', 'Горячий шоколад'],
    'Champagne · bottle': ['Champagne · bouteille', 'Champán · botella', 'Champagner · Flasche', 'Шампанское · бутылка'],
    'Franciacorta Magnum 1.5 L · bottle': ['Franciacorta Magnum 1,5 L · bouteille', 'Franciacorta Magnum 1,5 L · botella', 'Franciacorta Magnum 1,5 l · Flasche', 'Франчакорта, магнум 1,5 л · бутылка'],
    'Cocktail (not coffee)': ['Cocktail (pas le café)', 'Cóctel (no es café)', 'Cocktail (kein Kaffee)', 'Коктейль (не кофе)'],
    'Chocolate lava soufflé': ['Soufflé au cœur coulant au chocolat', 'Soufflé de chocolate con corazón fundido', 'Schokoladensoufflé mit flüssigem Kern', 'Шоколадное суфле с жидкой начинкой'],
    'Pistachio lava soufflé': ['Soufflé au cœur coulant à la pistache', 'Soufflé de pistacho con corazón fundido', 'Pistaziensoufflé mit flüssigem Kern', 'Фисташковое суфле с жидкой начинкой'],
    'Tiramisu': ['', '', '', 'Тирамису'],
    'Lasagne with Bolognese meat sauce': ['Lasagnes à la bolognaise', 'Lasaña a la boloñesa', 'Lasagne mit Bolognese-Sauce', 'Лазанья с соусом болоньезе'],
    'Spaghetti with pecorino and black pepper': ['Spaghetti au pecorino et au poivre noir', 'Espaguetis con pecorino y pimienta negra', 'Spaghetti mit Pecorino und schwarzem Pfeffer', 'Спагетти с пекорино и чёрным перцем'],
    'Aubergine parmigiana': ['Aubergines à la parmigiana', 'Berenjenas a la parmesana', 'Auberginen-Parmigiana', 'Баклажаны пармиджана'],
    'Lemon liqueur': ['Liqueur de citron', 'Licor de limón', 'Zitronenlikör', 'Лимонный ликёр'],
    'Herbal liqueur': ['Liqueur aux herbes', 'Licor de hierbas', 'Kräuterlikör', 'Травяной ликёр'],
    'Whiskey': ['Whiskey', 'Whiskey', 'Whiskey', 'Виски'],
    'Olive oil, salt and rosemary': ['Huile d’olive, sel et romarin', 'Aceite de oliva, sal y romero', 'Olivenöl, Salz und Rosmarin', 'Оливковое масло, соль и розмарин'],
    'Mortadella, stracciatella, chopped pistachios': ['Mortadelle, stracciatella, éclats de pistache', 'Mortadela, stracciatella, pistacho troceado', 'Mortadella, Stracciatella, gehackte Pistazien', 'Мортаделла, страчателла, дроблёные фисташки'],
    'Cooked ham and cheese': ['Jambon blanc et fromage', 'Jamón cocido y queso', 'Kochschinken und Käse', 'Варёная ветчина и сыр'],
    'Speck and smoked scamorza': ['Speck et scamorza fumée', 'Speck y scamorza ahumada', 'Speck und geräucherter Scamorza', 'Шпек и копчёная скаморца'],
    'Bresaola, rocket and Grana': ['Bresaola, roquette et grana', 'Bresaola, rúcula y grana', 'Bresaola, Rucola und Grana', 'Брезаола, рукола и грана'],
    'Mini mozzarella, cherry tomatoes, Genovese pesto cream': ['Mini-mozzarellas, tomates cerises, crème de pesto génois', 'Mini mozzarellas, tomates cherry, crema de pesto genovés', 'Mini-Mozzarella, Kirschtomaten, Genueser Pestocreme', 'Мини-моцарелла, томаты черри, крем из песто по-генуэзски'],
    'Spaghetti with tomato sauce': ['Spaghetti à la sauce tomate', 'Espaguetis con salsa de tomate', 'Spaghetti mit Tomatensauce', 'Спагетти с томатным соусом'],
    'Homemade pasta with tomato sauce, speck and mushrooms': ['Pâtes maison à la sauce tomate, speck et champignons', 'Pasta casera con salsa de tomate, speck y setas', 'Hausgemachte Pasta mit Tomatensauce, Speck und Pilzen', 'Домашняя паста в томатном соусе со шпеком и грибами'],
    'Cereal and legume soup': ['Soupe de céréales et de légumineuses', 'Sopa de cereales y legumbres', 'Suppe aus Getreide und Hülsenfrüchten', 'Суп из злаков и бобовых'],
    'Spaghetti alla carbonara': ['Spaghetti à la carbonara', 'Espaguetis a la carbonara', 'Spaghetti Carbonara', 'Спагетти карбонара'],
    'Risotto with porcini mushrooms': ['Risotto aux cèpes', 'Risotto de boletus', 'Risotto mit Steinpilzen', 'Ризотто с белыми грибами'],
    'Ravioli filled with ricotta and spinach, cherry tomato and basil': ['Raviolis ricotta-épinards, tomate cerise et basilic', 'Raviolis rellenos de ricotta y espinacas, tomate cherry y albahaca', 'Ravioli mit Ricotta-Spinat-Füllung, Kirschtomate und Basilikum', 'Равиоли с рикоттой и шпинатом, томаты черри и базилик'],
    'Meatballs in tomato sauce with tomatoes and peas': ['Boulettes de viande à la sauce tomate, tomates et petits pois', 'Albóndigas en salsa de tomate con tomates y guisantes', 'Fleischbällchen in Tomatensauce mit Tomaten und Erbsen', 'Тефтели в томатном соусе с помидорами и зелёным горошком'],
    'Chicken fillet with mushrooms and potatoes': ['Filet de poulet aux champignons et pommes de terre', 'Filete de pollo con setas y patatas', 'Hähnchenfilet mit Pilzen und Kartoffeln', 'Куриное филе с грибами и картофелем'],
    'Breaded chicken cutlet with potato wedges': ['Escalope de poulet panée et pommes de terre en quartiers', 'Pollo empanado con patatas gajo', 'Paniertes Hähnchenschnitzel mit Kartoffelspalten', 'Куриная котлета в панировке с картофельными дольками'],
    'Sparkling wine · glass': ['Vin mousseux · verre', 'Vino espumoso · copa', 'Schaumwein · Glas', 'Игристое вино · бокал'],
    'Sparkling wine · bottle': ['Vin mousseux · bouteille', 'Vino espumoso · botella', 'Schaumwein · Flasche', 'Игристое вино · бутылка'],
    'White wine · glass': ['Vin blanc · verre', 'Vino blanco · copa', 'Weißwein · Glas', 'Белое вино · бокал'],
    'White wine · bottle': ['Vin blanc · bouteille', 'Vino blanco · botella', 'Weißwein · Flasche', 'Белое вино · бутылка'],
    'Red wine · glass': ['Vin rouge · verre', 'Vino tinto · copa', 'Rotwein · Glas', 'Красное вино · бокал'],
    'Red wine · bottle': ['Vin rouge · bouteille', 'Vino tinto · botella', 'Rotwein · Flasche', 'Красное вино · бутылка'],
    'Red wine, Friuli Venezia Giulia 2024 · glass': ['Vin rouge, Frioul-Vénétie Julienne 2024 · verre', 'Vino tinto, Friul-Venecia Julia 2024 · copa', 'Rotwein, Friaul-Julisch Venetien 2024 · Glas', 'Красное вино, Фриули — Венеция-Джулия, 2024 · бокал'],
    'Red wine, Friuli Venezia Giulia 2024 · bottle': ['Vin rouge, Frioul-Vénétie Julienne 2024 · bouteille', 'Vino tinto, Friul-Venecia Julia 2024 · botella', 'Rotwein, Friaul-Julisch Venetien 2024 · Flasche', 'Красное вино, Фриули — Венеция-Джулия, 2024 · бутылка'],
    'Peroni beer': ['Bière Peroni', 'Cerveza Peroni', 'Peroni-Bier', 'Пиво Peroni'],
    'Ichnusa beer 0.5 L': ['Bière Ichnusa 0,5 L', 'Cerveza Ichnusa 0,5 L', 'Ichnusa-Bier 0,5 l', 'Пиво Ichnusa 0,5 л'],
  });

  /* ---------- helpers ---------- */
  const L = () => (TX[document.documentElement.lang] ? document.documentElement.lang : 'it');
  const LOC = { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', es: 'es-ES', de: 'de-DE', ru: 'ru-RU' };
  const secName = (id, it, en) => (L() === 'it' ? it : L() === 'en' ? en : SEC4[L()]?.[id] || en);
  const T = (k, v = {}) => String(TX[L()][k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = n => '€ ' + Number(n || 0).toFixed(2).replace('.', ',');
  const ls = { get(k, d) { try { const v = localStorage.getItem('ro-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
               set(k, v) { try { localStorage.setItem('ro-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
  async function rpc(fn, body) {
    let res;
    try {
      res = await fetch(API + fn, { method: 'POST', headers: HEADERS, body: JSON.stringify(body || {}) });
    } catch { throw new Error('net'); }
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error((data && data.message) || 'net');
    return data;
  }
  const hm = s => String(s || '').slice(0, 5);
  const romeNow = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
  const localOpen = h => { const n = romeNow(), f = hm(h.from), t = hm(h.to); return f <= t ? n >= f && n < t : n >= f || n < t; };

  /* ---------- state ---------- */
  const qs = new URLSearchParams(location.search);
  const qRoom = (qs.get('room') || '').trim().toUpperCase();
  const TEST = qs.get('prova') === '1' || qs.get('test') === '1';   // secret test link: works before it is switched on, at any hour
  const qBld = ['HCO', 'DEP'].includes((qs.get('b') || '').toUpperCase()) ? qs.get('b').toUpperCase() : '';
  let menu = null, hours = { from: '17:00', to: '01:00' }, roomFee = 10, open = localOpen(hours);
  let cart = ls.get('cart', {});            // id → {qty, note}
  let form = ls.get('form', { room: qRoom, bld: qBld, name: '', note: '' });
  let agree = false;   // the guest must tick "I really want to order" every time
  if (qRoom) form.room = qRoom; if (qBld) form.bld = qBld;
  let last = ls.get('last', null);          // {uid, at, room}
  let view = 'menu', sec = null, sending = false, err = '', pollT = null, status = null;

  /* ---------- CTA on the page ---------- */
  const cta = document.createElement('button');
  cta.className = 'ro-cta'; cta.type = 'button'; cta.hidden = true;   // shown only when the database answers and it is switched on
  document.body.appendChild(cta);
  function drawCta() {
    const n = Object.values(cart).reduce((a, c) => a + c.qty, 0);
    cta.hidden = !menu || (!menu.live && !TEST);
    const trk = tracking();
    const locked = !open && !trk;
    cta.classList.toggle('closed', locked);
    cta.setAttribute('aria-disabled', locked);
    const small = trk ? (trk.eta ? `${T('etaL')} · ${T('etaAt', { t: trk.at })}` : T('okH'))
      : open ? T('ctaSub', { h: `${hm(hours.from)} – ${hm(hours.to)}` }) : T('ctaLock', { f: hm(hours.from) });
    cta.innerHTML = `<span class="ro-bell" aria-hidden="true">${locked ? LOCK : BELL}</span><span class="ro-ct"><b>${TEST ? '🧪 ' : ''}${esc(trk ? T('view') : T('cta'))}</b><small>${esc(small)}</small></span>${n && open && !trk ? `<span class="ro-n">${n}</span>` : ''}`;
  }
  cta.onclick = () => {
    // before opening time the button is locked: it only wiggles
    if (!open && !tracking()) { cta.classList.remove('nope'); void cta.offsetWidth; cta.classList.add('nope'); try { navigator.vibrate && navigator.vibrate(30); } catch { /* ignore */ } return; }
    view = last && (!status?.done || tracking()) ? 'sent' : 'menu'; openSheet();
  };

  /* ---------- the sheet ---------- */
  const sh = document.createElement('div');
  sh.className = 'ro-sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.hidden = true;
  document.body.appendChild(sh);
  function openSheet() { sh.hidden = false; document.documentElement.classList.add('ro-lock'); requestAnimationFrame(() => sh.classList.add('in')); draw(); load(); if (view === 'sent') poll(); }
  function closeSheet() { sh.classList.remove('in'); document.documentElement.classList.remove('ro-lock'); setTimeout(() => { sh.hidden = true; }, 350); clearTimeout(pollT); }
  addEventListener('keydown', e => { if (e.key === 'Escape' && !sh.hidden) closeSheet(); });

  const byId = id => menu?.items.find(m => m.id === id);
  // Italian name as the title (as on the printed menu), the English line under it
  const GENERIC = /^(cocktails?|vino|wine|bibita|drink)$/i;
  const nm = m => m.it;
  const subName = m => {
    const x = DISH4[L()];
    if (x && m.en && x[m.en] != null) return x[m.en] === m.it ? '' : x[m.en];   // French, Spanish, German, Russian
    if (!m.en || m.en === m.it || GENERIC.test(m.en)) return '';
    return m.en;
  };
  const lines = () => Object.entries(cart).map(([id, c]) => ({ m: byId(id), ...c, id })).filter(l => l.m);
  const subtotal = () => lines().reduce((a, l) => a + l.qty * l.m.p, 0);
  const count = () => lines().reduce((a, l) => a + l.qty, 0);
  const save = () => { ls.set('cart', cart); ls.set('form', form); };

  function setQty(id, d) {
    const c = cart[id] || { qty: 0, note: '' };
    c.qty = Math.max(0, Math.min(20, c.qty + d));
    if (c.qty) cart[id] = c; else delete cart[id];
    save(); draw(); drawCta();
    try { navigator.vibrate && navigator.vibrate(8); } catch { /* ignore */ }
  }

  function head(title, backBtn) {
    return `<header class="ro-h">${backBtn ? `<button class="ro-ic" data-a="back" aria-label="${esc(T('back'))}">${ARROW}</button>` : '<span></span>'}
      <div class="ro-ht"><small>HOTEL CONCORDIA · ROMA</small><b>${esc(title)}</b></div>
      <button class="ro-ic" data-a="close" aria-label="${esc(T('close'))}">×</button></header>`;
  }

  function drawMenu() {
    if (!open) {
      return head(T('title')) + `<div class="ro-body ro-center"><div class="ro-moon">${MOON}</div><h2 class="ro-h2">${esc(T('closedH'))}</h2>
        <p class="ro-p">${esc(T('closedP', { f: hm(hours.from), t: hm(hours.to) }))}</p></div>`;
    }
    if (!menu) return head(T('title')) + `<div class="ro-body ro-center"><div class="ro-spin"></div>${err ? `<p class="ro-err">${esc(err)}</p>` : ''}</div>`;
    const present = SECS.filter(([id]) => menu.items.some(m => m.sec === id));
    if (!sec || !present.some(s => s[0] === sec)) sec = present[0]?.[0];
    const tabs = present.map(([id, it, en]) => `<button class="ro-tab${id === sec ? ' on' : ''}" data-sec="${id}">${esc(secName(id, it, en))}</button>`).join('');
    const body = present.map(([id, it, en]) => {
      const rows = menu.items.filter(m => m.sec === id).map(m => {
        const q = cart[m.id]?.qty || 0, sub = subName(m);
        const ph = HAS_PHOTO.has(m.id) ? `<img class="ro-ph" src="media/dishes/${encodeURIComponent(m.id)}.jpg" alt="" loading="lazy" decoding="async">` : '';
        return `<div class="ro-it${m.out ? ' out' : ''}${ph ? ' has-ph' : ''}">${ph}<div class="ro-tx"><h4>${esc(nm(m))}</h4>${sub ? `<p>${esc(sub)}</p>` : ''}
          <span class="ro-pr">${m.out ? esc(T('soldOut')) : eur(m.p)}</span></div>
          ${m.out ? '' : q ? `<div class="ro-step"><button data-q="${esc(m.id)}" data-d="-1" aria-label="−">−</button><b>${q}</b><button data-q="${esc(m.id)}" data-d="1" aria-label="+">+</button></div>`
                       : `<button class="ro-add" data-q="${esc(m.id)}" data-d="1">${esc(T('add'))}</button>`}</div>`;
      }).join('');
      return `<section class="ro-sec" id="ro-${id}" data-sec="${id}"><h3>${esc(secName(id, it, en))}</h3>${rows}</section>`;
    }).join('');
    const n = count();
    return head(T('title')) + `<nav class="ro-tabs">${tabs}</nav><div class="ro-body" id="roScroll"><p class="ro-intro">${esc(T('intro'))}</p>${body}<div class="ro-pad"></div></div>
      ${n ? `<div class="ro-bar"><button class="ro-go" data-a="cart"><span>${esc(T('view'))} · ${esc(n === 1 ? T('item1') : T('items', { n }))}</span><b>${eur(subtotal() + roomFee)}</b></button></div>` : ''}`;
  }

  function drawCart() {
    const ls_ = lines(), sub = subtotal();
    if (!ls_.length) return head(T('yourOrder'), true) + `<div class="ro-body ro-center"><p class="ro-p">${esc(T('cartEmpty'))}</p><button class="ro-ghost" data-a="back">${esc(T('back'))}</button></div>`;
    return head(T('yourOrder'), true) + `<div class="ro-body"><div class="ro-card">
      ${ls_.map(l => `<div class="ro-ln"><div class="ro-step sm"><button data-q="${esc(l.id)}" data-d="-1" aria-label="−">−</button><b>${l.qty}</b><button data-q="${esc(l.id)}" data-d="1" aria-label="+">+</button></div>
        <div class="ro-lt"><b>${esc(nm(l.m))}</b><input class="ro-ni" data-note="${esc(l.id)}" maxlength="120" placeholder="${esc(T('dishNote'))}…" value="${esc(l.note || '')}"></div><span class="ro-lp">${eur(l.qty * l.m.p)}</span></div>`).join('')}
      <div class="ro-sum"><span>${esc(T('sub'))}</span><span>${eur(sub)}</span></div>
      <div class="ro-sum"><span>${esc(T('fee'))}</span><span>${eur(roomFee)}</span></div>
      <div class="ro-sum ro-tot"><span>${esc(T('total'))}</span><span>${eur(sub + roomFee)}</span></div></div>
      <div class="ro-nb">${T('nb')}</div>
      <div class="ro-card ro-form">
        <div class="ro-lbl">${esc(T('bld'))}</div>
        <div class="ro-seg" role="radiogroup">${Object.entries(BLD).map(([k, v]) => `<button type="button" role="radio" aria-checked="${form.bld === k}" class="${form.bld === k ? 'on' : ''}" data-bld="${k}">${esc(v)}</button>`).join('')}</div>
        <label>${esc(T('room'))}<input id="roRoom" class="ro-big" inputmode="numeric" autocomplete="off" maxlength="6" value="${esc(form.room)}" placeholder="101"></label>
        <label>${esc(T('name'))}<input id="roName" autocomplete="family-name" maxlength="60" value="${esc(form.name)}"></label>
        <label>${esc(T('note'))}<textarea id="roNote" maxlength="300" rows="2">${esc(form.note)}</textarea></label></div>
      <div class="ro-warn"><b>⚠️ ${esc(T('warnH'))}</b><p>${T('warn', { room: esc(form.room || '…') })}</p>
        <label class="ro-agree"><input type="checkbox" id="roAgree" ${agree ? 'checked' : ''}><span>${esc(T('agree'))}</span></label></div>
      ${err ? `<p class="ro-err" role="alert">${esc(err)}</p>` : ''}<div class="ro-pad"></div></div>
      <div class="ro-bar"><button class="ro-go gold${sending || !agree ? ' dim' : ''}" data-a="send" ${sending ? 'disabled' : ''}><span>${esc(sending ? T('sending') : T('send', { t: eur(sub + roomFee) }))}</span></button></div>`;
  }

  /* ---------- the tracker (after the waiter confirms with an arrival time) ---------- */
  let skew = 0;   // phone clock vs. server clock
  const fmt = ms => new Date(ms).toLocaleTimeString(LOC[L()], { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
  function tracking() {
    const s = status;
    if (!s || s.status !== 'confirmed' || !s.decidedAt) return null;
    const from = Date.parse(s.decidedAt), eta = Number(s.eta) || 0, now = Date.now() + skew;
    const arrive = from + (eta || 25) * 60e3;
    if (now > arrive + 30 * 60e3) return null;                       // half an hour after: finished
    const p = Math.max(0, Math.min(1, (now - from) / (arrive - from)));
    const left = Math.max(0, Math.ceil((arrive - now) / 60e3));
    const step = p >= 1 ? 4 : p >= .7 ? 3 : 2;                         // 1 confirmed · 2 kitchen · 3 on the way · 4 at the door
    return { eta, p, left, step, at: fmt(arrive), late: now > arrive + 10 * 60e3 };
  }
  function drawTracker(s) {
    const k = tracking();
    if (!k) return `<div class="ro-state confirmed"><div class="ro-sic">${CHECK}</div><h2 class="ro-h2">${esc(T('doneH'))}</h2><p class="ro-p">${esc(T('doneP'))}</p></div>`;
    const R0 = 54, C = 2 * Math.PI * R0;
    const steps = ['st1', 'st2', 'st3', 'st4'].map((x, i) => `<li class="${i + 1 < k.step ? 'done' : i + 1 === k.step ? 'on' : ''}"><i></i><span>${esc(T(x))}</span></li>`).join('');
    return `<div class="ro-trk" style="--p:${k.p.toFixed(3)}">
      <div class="ro-dial"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="bg" cx="60" cy="60" r="${R0}"/>
        <circle class="fg" cx="60" cy="60" r="${R0}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - k.p)).toFixed(1)}"/></svg>
        <div class="ro-cloche" aria-hidden="true"><span class="st s1"></span><span class="st s2"></span><span class="st s3"></span>${CLOCHE}</div></div>
      <p class="ro-etal">${esc(T('etaL'))}</p>
      <div class="ro-eta">${k.eta ? (k.step >= 4 ? esc(T('etaSoon')) : esc(T('etaAt', { t: k.at }))) : esc(T('okH'))}</div>
      ${k.eta && k.step < 4 ? `<p class="ro-left">${esc(T('etaMin', { n: k.left }))}</p>` : ''}
      <ol class="ro-steps s${k.step}">${steps}</ol>
      <p class="ro-p">${esc(T('trkP', { room: last?.room || s.room || '' }))}</p>
      ${k.late ? `<p class="ro-p dim">${esc(T('slowP'))}</p>` : ''}</div>`;
  }
  let tickT = null;
  function tick() { clearInterval(tickT); tickT = setInterval(() => { if (!tracking()) { clearInterval(tickT); } if (view === 'sent' && !sh.hidden) draw(); drawCta(); }, 20000); }

  function drawSent() {
    const s = status || {}, st = s.status || 'new';
    const items = s.items || [];
    const at = last?.at ? new Date(last.at).toLocaleTimeString(LOC[L()], { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }) : '';
    const slow = st === 'new' && last?.at && Date.now() - last.at > 15 * 60e3;
    const icon = st === 'confirmed' ? CHECK : st === 'declined' ? CROSS : `<div class="ro-ring"></div>${BELL}`;
    if (st === 'confirmed') return head(T('title')) + `<div class="ro-body">${drawTracker(s)}
      ${items.length ? `<div class="ro-card">${items.map(l => `<div class="ro-sum"><span>${l.qty}× ${esc(l.it)}</span><span>${eur(l.qty * l.p)}</span></div>`).join('')}
        <div class="ro-sum"><span>${esc(T('fee'))}</span><span>${eur(s.roomFee)}</span></div><div class="ro-sum ro-tot"><span>${esc(T('total'))}</span><span>${eur(s.total)}</span></div></div>
        <div class="ro-nb">${T('nb')}</div>` : ''}
      <button class="ro-ghost" data-a="again">${esc(T('again'))}</button><div class="ro-pad"></div></div>`;
    return head(T('title')) + `<div class="ro-body"><div class="ro-state ${st}"><div class="ro-sic">${icon}</div>
      <h2 class="ro-h2">${esc(st === 'confirmed' ? T('okH') : st === 'declined' ? T('noH') : T('waitH'))}</h2>
      <p class="ro-p">${esc(st === 'confirmed' ? T('okP', { room: last?.room || '' }) : st === 'declined' ? (s.reason || T('noP')) : T('waitP'))}</p>
      ${st === 'declined' && s.reason ? `<p class="ro-p dim">${esc(T('noP'))}</p>` : ''}${slow ? `<p class="ro-p dim">${esc(T('slowP'))}</p>` : ''}
      ${at ? `<p class="ro-meta">${esc(T('at', { t: at }))}</p>` : ''}</div>
      ${items.length ? `<div class="ro-card">${items.map(l => `<div class="ro-sum"><span>${l.qty}× ${esc(l.it)}</span><span>${eur(l.qty * l.p)}</span></div>`).join('')}
        <div class="ro-sum"><span>${esc(T('fee'))}</span><span>${eur(s.roomFee)}</span></div><div class="ro-sum ro-tot"><span>${esc(T('total'))}</span><span>${eur(s.total)}</span></div></div>
        <div class="ro-nb">${T('nb')}</div>` : ''}
      ${st !== 'new' ? `<button class="ro-ghost" data-a="again">${esc(T('again'))}</button>` : ''}<div class="ro-pad"></div></div>`;
  }

  function draw() {
    if (sh.hidden) return;
    const keep = $id('roScroll')?.scrollTop;
    sh.innerHTML = `<div class="ro-in">${view === 'cart' ? drawCart() : view === 'sent' ? drawSent() : drawMenu()}</div>`;
    if (keep != null && $id('roScroll')) $id('roScroll').scrollTop = keep;
    bind();
  }
  const $id = id => document.getElementById(id);

  function bind() {
    sh.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => act(b.dataset.a); });
    sh.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => setQty(b.dataset.q, +b.dataset.d); });
    sh.querySelectorAll('[data-note]').forEach(i => { i.oninput = () => { if (cart[i.dataset.note]) { cart[i.dataset.note].note = i.value; save(); } }; });
    sh.querySelectorAll('.ro-tab').forEach(b => { b.onclick = () => {
      sec = b.dataset.sec; sh.querySelectorAll('.ro-tab').forEach(x => x.classList.toggle('on', x === b));
      const el = $id('ro-' + sec), sc = $id('roScroll'); if (el && sc) sc.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' });
      b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }; });
    const sc = $id('roScroll');
    if (sc && view === 'menu') sc.onscroll = () => {
      const cur = [...sc.querySelectorAll('.ro-sec')].filter(s => s.offsetTop - sc.scrollTop < 90).pop();
      if (cur && cur.dataset.sec !== sec) { sec = cur.dataset.sec; sh.querySelectorAll('.ro-tab').forEach(x => { const on = x.dataset.sec === sec; x.classList.toggle('on', on); if (on) x.scrollIntoView({ inline: 'center', block: 'nearest' }); }); }
    };
    const f = (id, k, up) => { const i = $id(id); if (i) i.oninput = () => { form[k] = up ? i.value.toUpperCase() : i.value; save(); }; };
    f('roName', 'name'); f('roNote', 'note');
    const rm = $id('roRoom'); if (rm) rm.oninput = () => { form.room = rm.value.toUpperCase(); save(); const w = sh.querySelector('.ro-warn p'); if (w) w.innerHTML = T('warn', { room: esc(form.room || '…') }); };
    sh.querySelectorAll('[data-bld]').forEach(x => { x.onclick = () => { form.bld = x.dataset.bld; save(); sh.querySelectorAll('[data-bld]').forEach(y => { const on = y === x; y.classList.toggle('on', on); y.setAttribute('aria-checked', on); }); }; });
    const ag = $id('roAgree'); if (ag) ag.onchange = () => { agree = ag.checked; const g = sh.querySelector('[data-a="send"]'); if (g) g.classList.toggle('dim', !agree); };
  }

  function act(a) {
    if (a === 'close') closeSheet();
    else if (a === 'back') { view = 'menu'; err = ''; draw(); }
    else if (a === 'cart') { view = 'cart'; err = ''; draw(); }
    else if (a === 'again') { last = null; status = null; ls.set('last', null); view = 'menu'; draw(); drawCta(); }
    else if (a === 'send') send();
  }

  function errText(code) {
    const c = String(code || '');
    if (c.startsWith('sold_out:')) return T('e_sold_out', { x: c.slice(9) });
    const k = 'e_' + c;
    return TX[L()][k] ? T(k, { f: hm(hours.from), t: hm(hours.to) }) : T('e_net');
  }

  async function send() {
    if (sending) return;
    form.room = form.room.trim().toUpperCase(); form.name = form.name.trim();
    if (!/^[A-Z0-9-]{1,6}$/.test(form.room)) { err = T('e_bad_room'); draw(); $id('roRoom')?.focus(); return; }
    if (!BLD[form.bld]) { err = T('e_bad_bld'); draw(); return; }
    if (!agree) { err = T('e_agree'); draw(); $id('roAgree')?.focus(); return; }
    sending = true; err = ''; draw();
    try {
      const r = await rpc('guest_order', { p: { test: TEST, room: form.room, building: form.bld, client: form.name.length >= 2 ? form.name : (L() === 'it' ? 'Ospite' : 'Guest'), phone: '', note: form.note, lang: L(),
        items: lines().map(l => ({ id: l.id, qty: l.qty, note: l.note || '' })) } });
      last = { uid: r.uid, at: Date.now(), room: form.room }; ls.set('last', last);
      status = { status: 'new', items: lines().map(l => ({ it: l.m.it, en: l.m.en, qty: l.qty, p: l.m.p })), total: r.total, roomFee: r.roomFee };
      cart = {}; agree = false; save(); view = 'sent'; sending = false; draw(); drawCta(); poll();
    } catch (e) {
      sending = false; err = errText(e.message); draw();
      if (/sold_out|gone/.test(e.message)) load(true);
    }
  }

  async function poll() {
    clearTimeout(pollT);
    if (!last?.uid) return;
    try {
      const s = await rpc('guest_order_status', { p_uid: last.uid });
      if (!s) { last = null; ls.set('last', null); status = null; if (view === 'sent') { view = 'menu'; draw(); } return; }
      if (s.now) skew = Date.parse(s.now) - Date.now();
      const changed = !status || status.status !== s.status;
      status = { ...s, done: s.status !== 'new' };
      if (s.status === 'confirmed') { tick(); drawCta(); }
      if (changed) { draw(); if (s.status !== 'new') { try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch { /* ignore */ } } }
    } catch { /* offline: try again */ }
    if (!status || status.status === 'new') if (Date.now() - (last?.at || 0) < 90 * 60e3) pollT = setTimeout(poll, document.hidden ? 20000 : 6000);
  }

  let loadedAt = 0;
  async function load(force) {
    if (!force && menu && Date.now() - loadedAt < 60e3) return;
    try {
      const r = await rpc('guest_menu');
      menu = r; loadedAt = Date.now(); hours = r.hours || hours; roomFee = Number(r.roomFee ?? 10); open = !!r.open || TEST; err = '';
      // dishes that disappeared or sold out leave the cart
      for (const id of Object.keys(cart)) { const m = byId(id); if (!m || m.out) delete cart[id]; }
      save();
    } catch { err = T('e_net'); open = localOpen(hours) || TEST; }
    drawCta(); draw();
  }

  // the language button of the menu changes <html lang>: draw again
  new MutationObserver(() => { drawCta(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // open/closed changes by itself at 17:00 and 01:00
  setInterval(() => { const o = localOpen(hours) || TEST; if (o !== open) load(true); }, 60e3);

  /* ---------- icons ---------- */
  var BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17h16"/><path d="M5.5 17a6.5 6.5 0 0 1 13 0"/><path d="M12 8V6.5"/><path d="M10.5 6.5h3"/><path d="M3 20h18"/></svg>';
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>';
  var CROSS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M9 9l6 6M15 9l-6 6"/></svg>';
  var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3"/></svg>';
  var CLOCHE = '<svg class="cl" viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 38a26 26 0 0 1 52 0z"/><path d="M2 42h60"/><circle cx="32" cy="9" r="3"/><path d="M16 30a16 16 0 0 1 9-11"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

  drawCta();
  load();
  if (last?.uid && Date.now() - last.at < 3 * 3600e3) poll();   // came back to the page: show the answer
})();
