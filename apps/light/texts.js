/* LIGHT-2 — LIGHT'S OWN TEXTS. Light-only strings live in this app (core rule 3): imported first by main.js, they join the shared dictionaries
   (core/i18n.js DICTS — t() and [data-i18n] read them like any other key). Every key has a text in each of Light's eight languages (the
   same as Night's: en, ru, es, pt, de, fr, it, ka); the shared start messages fall back to English in the six added ones for now (LIGHT-6). */
import { DICTS, langsAdd } from '../../core/i18n.js';

const K=['light.title','light.tag','light.play','light.privacy','light.how','light.ok'];   // LIGHT-14: the four old «How to play» lines (before the cards) removed
const ROWS={
  en:['Handsong','Play music with your hands, in front of the camera.','Play','Your camera picture never leaves this device. Nothing is sent anywhere.',
    'How to play','Got it'],
  ru:['Handsong','Играйте музыку руками — перед камерой.','Играть','Картинка с камеры не покидает ваше устройство. Ничего не отправляется.',
    'Как играть','Понятно'],
  es:['Handsong','Toca música con las manos, delante de la cámara.','Tocar','La imagen de tu cámara nunca sale de este dispositivo. No se envía nada.',
    'Cómo tocar','Entendido'],
  pt:['Handsong','Toque música com as mãos, diante da câmera.','Tocar','A imagem da sua câmera nunca sai deste dispositivo. Nada é enviado.',
    'Como tocar','Entendi'],
  de:['Handsong','Spiele Musik mit deinen Händen vor der Kamera.','Spielen','Dein Kamerabild verlässt dieses Gerät nie. Es wird nichts gesendet.',
    'So spielst du','Verstanden'],
  fr:['Handsong','Jouez de la musique avec vos mains, devant la caméra.','Jouer','L’image de votre caméra ne quitte jamais cet appareil. Rien n’est envoyé.',
    'Comment jouer','Compris'],
  it:['Handsong','Suona musica con le mani, davanti alla fotocamera.','Suona','L’immagine della fotocamera non lascia mai questo dispositivo. Non viene inviato nulla.',
    'Come suonare','Capito'],
  ka:['Handsong','დაუკარით მუსიკა ხელებით, კამერის წინ.','დაკვრა','კამერის გამოსახულება ამ მოწყობილობას არასდროს ტოვებს. არაფერი იგზავნება.',
    'როგორ დავუკრათ','გასაგებია'],
};
/* LIGHT-3b: the controls and their menus */
const K2=['light.key','light.a4','light.a4.note','light.scale','light.timbre','light.hands','light.left','light.right','light.fn.fx','light.fn.note','light.fn.hold','light.fn.therm',
  'light.field','light.field.rect','light.field.rows','light.oct.note','light.camera','light.sens','light.travel','light.short','light.long','light.fxsens','light.softer','light.stronger','light.close','light.camOne'];
const ROWS2={
  en:['Key','A above middle C (A4)','Usually 440. − and + change it by 1 Hz.','Scale','Sound','Hands','Left','Right','Effects','Notes','Notes held','Theremin',
    'Field','4 notes in a band','1 note in a band','Four octaves in a row, one per finger; the arrows move all four.','Camera','Sensitivity','Hand travel (reverb)','Short','Long','Effects','Softer','Stronger','Close','This device shows one camera only.'],
  ru:['Тональность','Ля первой октавы (A4)','Обычно 440. − и + меняют на 1 Гц.','Лад','Звук','Руки','Левая','Правая','Эффекты','Ноты','Ноты с удержанием','Терменвокс',
    'Поле','4 ноты в полосе','1 нота в полосе','Четыре октавы подряд, по одной на палец; стрелки сдвигают все четыре.','Камера','Чувствительность','Ход руки (ревер)','Короткий','Длинный','Эффекты','Мягче','Сильнее','Закрыть','На этом устройстве видна только одна камера.'],
  es:['Tonalidad','La central (A4)','Normalmente 440. − y + lo cambian de 1 Hz en 1 Hz.','Escala','Sonido','Manos','Izquierda','Derecha','Efectos','Notas','Notas sostenidas','Theremín',
    'Campo','4 notas por franja','1 nota por franja','Cuatro octavas seguidas, una por dedo; las flechas mueven las cuatro.','Cámara','Sensibilidad','Recorrido de la mano (reverberación)','Corto','Largo','Efectos','Más suave','Más fuerte','Cerrar','Este dispositivo solo muestra una cámara.'],
  pt:['Tonalidade','Lá central (A4)','Normalmente 440. − e + mudam de 1 Hz em 1 Hz.','Escala','Som','Mãos','Esquerda','Direita','Efeitos','Notas','Notas sustentadas','Teremim',
    'Campo','4 notas por faixa','1 nota por faixa','Quatro oitavas seguidas, uma por dedo; as setas movem as quatro.','Câmera','Sensibilidade','Percurso da mão (reverberação)','Curto','Longo','Efeitos','Mais suave','Mais forte','Fechar','Este dispositivo mostra só uma câmera.'],
  de:['Tonart','Kammerton A (A4)','Meist 440. − und + ändern ihn um 1 Hz.','Tonleiter','Klang','Hände','Links','Rechts','Effekte','Noten','Gehaltene Noten','Theremin',
    'Feld','4 Noten pro Streifen','1 Note pro Streifen','Vier Oktaven nacheinander, eine pro Finger; die Pfeile verschieben alle vier.','Kamera','Empfindlichkeit','Handweg (Hall)','Kurz','Lang','Effekte','Sanfter','Stärker','Schließen','Dieses Gerät zeigt nur eine Kamera.'],
  fr:['Tonalité','La du diapason (A4)','En général 440. − et + le changent de 1 Hz.','Gamme','Son','Mains','Gauche','Droite','Effets','Notes','Notes tenues','Thérémine',
    'Champ','4 notes par bande','1 note par bande','Quatre octaves à la suite, une par doigt ; les flèches déplacent les quatre.','Caméra','Sensibilité','Course de la main (réverbération)','Courte','Longue','Effets','Plus doux','Plus fort','Fermer','Cet appareil ne montre qu’une caméra.'],
  it:['Tonalità','La del diapason (A4)','Di solito 440. − e + lo cambiano di 1 Hz.','Scala','Suono','Mani','Sinistra','Destra','Effetti','Note','Note tenute','Theremin',
    'Campo','4 note per fascia','1 nota per fascia','Quattro ottave di fila, una per dito; le frecce spostano tutte e quattro.','Fotocamera','Sensibilità','Corsa della mano (riverbero)','Corta','Lunga','Effetti','Più morbido','Più forte','Chiudi','Questo dispositivo mostra una sola fotocamera.'],
  ka:['ტონალობა','პირველი ოქტავის ლა (A4)','ჩვეულებრივ 440. − და + ცვლის 1 ჰც-ით.','კილო','ხმა','ხელები','მარცხენა','მარჯვენა','ეფექტები','ნოტები','გაჩერებული ნოტები','თერმენვოქსი',
    'ველი','4 ნოტა ზოლში','1 ნოტა ზოლში','ოთხი ოქტავა ზედიზედ, თითო თითზე; ისრები ოთხივეს ერთად აჩოჩებს.','კამერა','მგრძნობელობა','ხელის სვლა (რევერბი)','მოკლე','გრძელი','ეფექტები','უფრო რბილად','უფრო ძლიერად','დახურვა','ამ მოწყობილობაზე მხოლოდ ერთი კამერა ჩანს.'],
};
/* LIGHT-4: the hand setup */
const K3=['light.cal.offerT','light.cal.offer','light.cal.set','light.cal.skip','light.cal.near','light.cal.wait','light.cal.hold','light.cal.back','light.cal.closer','light.cal.still',
  'light.cal.cancel','light.cal.doneT','light.cal.done','light.cal.failT','light.cal.fail','light.cal.again','light.cal.ok','light.cal.none'];
const ROWS3={
  en:['Set up your hand?','One step, about 10 seconds: show the camera the hand you play with. Then the reverb follows its movement more closely.','Set up','Later',
    'The nearest point','Hold your playing hand at the closest point it reaches while you play, the whole hand in the frame. From there it moves away.','Good. Hold your hand still…',
    'Your hand doesn’t fit the frame. Move it a little further from the camera.','The camera can’t see your hand clearly from this far. Come closer.','Your hand is moving. Hold it for a couple of seconds; you can rest your elbow on a table.',
    'Cancel','Done','Your hand is remembered. Nearer the camera, the sound is close and dry; farther, more reverb.','Not measured','The measurement didn’t work. Try again, holding your hand still.','Set up again','Your hand is set up','Your hand isn’t set up'],
  ru:['Настроить руку?','Один шаг, около 10 секунд: покажите камере руку, которой играете. Тогда ревер будет точнее следовать за её движением.','Настроить','Потом',
    'Ближняя точка','Держите играющую руку в самой близкой к камере точке, до которой она доходит во время игры, — вся рука в кадре. Отсюда она будет отходить.','Хорошо. Держите руку неподвижно…',
    'Рука не помещается в кадр. Отодвиньте её чуть дальше от камеры.','Камера плохо видит руку с такого расстояния. Подвиньтесь ближе.','Рука двигается. Подержите её пару секунд — можно опереться локтем о стол.',
    'Отмена','Готово','Рука запомнена. Ближе к камере — звук рядом и суше; дальше — больше ревера.','Не измерено','Замер не получился. Попробуйте ещё раз и держите руку неподвижно.','Настроить заново','Рука настроена','Рука не настроена'],
  es:['¿Ajustar tu mano?','Un paso, unos 10 segundos: muestra a la cámara la mano con la que tocas. Así la reverberación seguirá mejor su movimiento.','Ajustar','Más tarde',
    'El punto más cercano','Mantén la mano que toca en el punto más cercano a la cámara al que llega al tocar, toda la mano en el encuadre. Desde ahí se alejará.','Bien. Mantén la mano quieta…',
    'La mano no cabe en el encuadre. Aléjala un poco de la cámara.','Desde tan lejos la cámara no ve bien la mano. Acércate.','La mano se mueve. Mantenla un par de segundos; puedes apoyar el codo en la mesa.',
    'Cancelar','Listo','Tu mano está guardada. Cerca de la cámara, el sonido es cercano y seco; más lejos, más reverberación.','Sin medir','La medición no salió. Vuelve a intentarlo con la mano quieta.','Ajustar de nuevo','Tu mano está ajustada','Tu mano no está ajustada'],
  pt:['Ajustar sua mão?','Um passo, cerca de 10 segundos: mostre à câmera a mão com que você toca. Assim a reverberação acompanha melhor o movimento.','Ajustar','Depois',
    'O ponto mais próximo','Segure a mão que toca no ponto mais próximo da câmera a que ela chega ao tocar, a mão inteira no quadro. Dali ela vai se afastar.','Bom. Mantenha a mão parada…',
    'A mão não cabe no quadro. Afaste-a um pouco da câmera.','Daí a câmera não vê bem a mão. Chegue mais perto.','A mão está se mexendo. Segure-a por alguns segundos; pode apoiar o cotovelo na mesa.',
    'Cancelar','Pronto','Sua mão foi guardada. Perto da câmera, o som fica próximo e seco; mais longe, mais reverberação.','Não medido','A medição não deu certo. Tente de novo, com a mão parada.','Ajustar de novo','Sua mão está ajustada','Sua mão não está ajustada'],
  de:['Hand einrichten?','Ein Schritt, etwa 10 Sekunden: Zeig der Kamera die Hand, mit der du spielst. Dann folgt der Hall ihrer Bewegung genauer.','Einrichten','Später',
    'Der nächste Punkt','Halte die Spielhand an den Punkt, der der Kamera beim Spielen am nächsten kommt, die ganze Hand im Bild. Von dort entfernt sie sich.','Gut. Halte die Hand still…',
    'Die Hand passt nicht ins Bild. Halte sie etwas weiter von der Kamera weg.','Aus dieser Entfernung sieht die Kamera die Hand schlecht. Komm näher.','Die Hand bewegt sich. Halte sie ein paar Sekunden still; du kannst den Ellbogen auf den Tisch stützen.',
    'Abbrechen','Fertig','Deine Hand ist gespeichert. Nah an der Kamera klingt es nah und trocken, weiter weg mit mehr Hall.','Nicht gemessen','Die Messung hat nicht geklappt. Versuch es noch einmal und halte die Hand still.','Neu einrichten','Deine Hand ist eingerichtet','Deine Hand ist nicht eingerichtet'],
  fr:['Régler votre main ?','Une étape, environ 10 secondes : montrez à la caméra la main avec laquelle vous jouez. La réverbération suivra mieux son mouvement.','Régler','Plus tard',
    'Le point le plus proche','Tenez la main qui joue au point le plus proche de la caméra qu’elle atteint en jouant, toute la main dans le cadre. Elle s’éloignera de là.','Bien. Gardez la main immobile…',
    'La main ne tient pas dans le cadre. Éloignez-la un peu de la caméra.','De si loin, la caméra voit mal la main. Approchez-vous.','La main bouge. Tenez-la deux secondes ; vous pouvez poser le coude sur la table.',
    'Annuler','Terminé','Votre main est enregistrée. Près de la caméra, le son est proche et sec ; plus loin, plus de réverbération.','Non mesuré','La mesure n’a pas marché. Réessayez en gardant la main immobile.','Régler à nouveau','Votre main est réglée','Votre main n’est pas réglée'],
  it:['Impostare la mano?','Un passo, circa 10 secondi: mostra alla fotocamera la mano con cui suoni. Così il riverbero seguirà meglio il suo movimento.','Imposta','Più tardi',
    'Il punto più vicino','Tieni la mano che suona nel punto più vicino alla fotocamera che raggiunge suonando, tutta la mano nell’inquadratura. Da lì si allontanerà.','Bene. Tieni ferma la mano…',
    'La mano non sta nell’inquadratura. Allontanala un po’ dalla fotocamera.','Da così lontano la fotocamera vede male la mano. Avvicinati.','La mano si muove. Tienila ferma un paio di secondi; puoi appoggiare il gomito sul tavolo.',
    'Annulla','Fatto','La tua mano è salvata. Vicino alla fotocamera il suono è vicino e asciutto; più lontano, più riverbero.','Non misurato','La misura non è riuscita. Riprova tenendo ferma la mano.','Imposta di nuovo','La tua mano è impostata','La tua mano non è impostata'],
  ka:['ხელი მოვარგოთ?','ერთი ნაბიჯი, დაახლოებით 10 წამი: აჩვენეთ კამერას ხელი, რომლითაც უკრავთ. მაშინ რევერბი უფრო ზუსტად გაჰყვება მის მოძრაობას.','მორგება','მოგვიანებით',
    'უახლოესი წერტილი','დაიჭირეთ დამკვრელი ხელი კამერასთან უახლოეს წერტილში, სადამდეც დაკვრისას აღწევს, მთელი ხელი კადრში. იქიდან ის დაშორდება.','კარგია. გააჩერეთ ხელი…',
    'ხელი კადრში არ ეტევა. ოდნავ დააშორეთ კამერას.','ამ მანძილიდან კამერა ხელს კარგად ვერ ხედავს. მიუახლოვდით.','ხელი მოძრაობს. გააჩერეთ რამდენიმე წამით; შეგიძლიათ იდაყვი მაგიდას დააყრდნოთ.',
    'გაუქმება','მზადაა','ხელი დამახსოვრებულია. კამერასთან ახლოს ხმა ახლოა და მშრალი; შორს — მეტი რევერბი.','არ გაიზომა','გაზომვა ვერ მოხერხდა. სცადეთ ხელახლა, ხელი გააჩერეთ.','ხელახლა მორგება','ხელი მორგებულია','ხელი არ არის მორგებული'],
};
/* LIGHT-5: the clip */
const K4=['light.clip.rec','light.clip.stop','light.clip.title','light.clip.share','light.clip.done','light.clip.savePhotos','light.clip.saved','light.clip.mute','light.clip.unmute','light.clip.hint','light.clip.cannot','light.clip.failed'];
const ROWS4={
  en:['Record a clip','Stop recording','Your clip','Share','Done','Save to Photos','Saved to Downloads on this device','Sound off','Sound on','Like how it sounds? Record a clip of up to a minute and send it to friends.','This browser can’t record clips.','The clip didn’t work. Try again.'],
  ru:['Записать ролик','Остановить запись','Ваш ролик','Поделиться','Готово','Сохранить в Фото','Сохранён в «Загрузки» на этом устройстве','Выключить звук','Включить звук','Нравится, как звучит? Запишите ролик до минуты и отправьте друзьям.','Этот браузер не умеет записывать ролики.','Ролик не получился. Попробуйте ещё раз.'],
  es:['Grabar un vídeo','Detener la grabación','Tu vídeo','Compartir','Listo','Guardar en Fotos','Guardado en Descargas de este dispositivo','Quitar el sonido','Poner el sonido','¿Te gusta cómo suena? Graba un vídeo de hasta un minuto y envíalo a tus amigos.','Este navegador no puede grabar vídeos.','El vídeo no salió. Inténtalo de nuevo.'],
  pt:['Gravar um vídeo','Parar a gravação','Seu vídeo','Compartilhar','Pronto','Salvar em Fotos','Salvo em Downloads neste dispositivo','Tirar o som','Ligar o som','Gostou do som? Grave um vídeo de até um minuto e mande para os amigos.','Este navegador não consegue gravar vídeos.','O vídeo não deu certo. Tente de novo.'],
  de:['Clip aufnehmen','Aufnahme beenden','Dein Clip','Teilen','Fertig','In Fotos sichern','In den Downloads dieses Geräts gespeichert','Ton aus','Ton an','Gefällt dir der Klang? Nimm einen Clip von bis zu einer Minute auf und schick ihn Freunden.','Dieser Browser kann keine Clips aufnehmen.','Der Clip hat nicht geklappt. Versuch es noch einmal.'],
  fr:['Enregistrer une vidéo','Arrêter l’enregistrement','Votre vidéo','Partager','Terminé','Enregistrer dans Photos','Enregistrée dans les téléchargements de cet appareil','Couper le son','Remettre le son','Vous aimez le son ? Enregistrez une vidéo d’une minute au plus et envoyez-la à vos amis.','Ce navigateur ne sait pas enregistrer de vidéo.','La vidéo n’a pas marché. Réessayez.'],
  it:['Registra un video','Ferma la registrazione','Il tuo video','Condividi','Fatto','Salva in Foto','Salvato nei Download di questo dispositivo','Togli l’audio','Attiva l’audio','Ti piace come suona? Registra un video fino a un minuto e mandalo agli amici.','Questo browser non sa registrare video.','Il video non è riuscito. Riprova.'],
  ka:['ვიდეოს ჩაწერა','ჩაწერის შეჩერება','თქვენი ვიდეო','გაზიარება','მზადაა','ფოტოებში შენახვა','შენახულია ამ მოწყობილობის „ჩამოტვირთვებში“','ხმის გამორთვა','ხმის ჩართვა','მოგწონთ, როგორ ჟღერს? ჩაწერეთ ვიდეო წუთამდე და გაუგზავნეთ მეგობრებს.','ეს ბრაუზერი ვიდეოს ვერ იწერს.','ვიდეო ვერ გამოვიდა. სცადეთ ხელახლა.'],
};
/* LIGHT-5b: the teaching cards */
const K5=['light.card.play.t','light.card.play.b','light.card.depth.t','light.card.depth.b','light.card.fx.t','light.card.fx.b','light.card.menu.t','light.card.menu.b','light.card.clip.t','light.card.clip.b',
  'light.card.skip','light.card.next','light.card.go','light.card.of'];
const ROWS5={   // LIGHT-6c: the founder's Russian wording (2026-11-27), the other languages translated from it
  en:['Play','Raise and lower your right hand to choose the pitch. Touch any finger to your thumb and a note sounds: each finger has its own note, and several notes can sound at once.',
    'Volume and reverb','Move the hand that plays left or right and the sound gets quieter or louder. Nearer the camera, less reverb; farther, more.',
    'Effects','Left hand: each finger is an effect — delay, vibrato, tremolo, brightness. Touch any finger to your thumb and move up or down to change the effect.',
    'The buttons','Take your hands out of view: the key and the scale appear on top, the other settings below.',
    'Your clip','The round button at the top right records a clip of up to a minute, with the camera picture and the sound.','Skip','Next','Play','{n} of {m}'],
  ru:['Игра','Поднимайте и опускайте правую руку — так выбирается высота ноты. Соедините любой палец с большим — появится звук ноты: у каждого пальца своя нота, звучать могут сразу несколько нот.',
    'Громкость и ревер','Играющая ноты рука вправо-влево — звук становится тише или громче. Ближе к камере меньше реверберации, дальше — больше.',
    'Эффекты','Левая рука: каждый палец — эффект: дилей, вибрато, тремоло, яркость. Сведите любой палец с большим и ведите вверх или вниз, чтобы менять параметры эффекта.',
    'Кнопки','Уберите руки из кадра: сверху появятся тональность и лад, ниже — другие настройки.',
    'Ваш ролик','Круглая кнопка справа вверху записывает ролик до минуты — с картинкой камеры и звуком.','Пропустить','Дальше','Играть','{n} из {m}'],
  es:['Tocar','Sube y baja la mano derecha para elegir la altura de la nota. Junta cualquier dedo con el pulgar y sonará una nota: cada dedo tiene la suya, y pueden sonar varias notas a la vez.',
    'Volumen y reverberación','Mueve la mano que toca a izquierda o derecha y el sonido baja o sube. Cerca de la cámara, menos reverberación; más lejos, más.',
    'Efectos','Mano izquierda: cada dedo es un efecto — delay, vibrato, trémolo, brillo. Junta cualquier dedo con el pulgar y muévelo arriba o abajo para cambiar el efecto.',
    'Los botones','Saca las manos del encuadre: arriba aparecen la tonalidad y la escala, y debajo, los demás ajustes.',
    'Tu vídeo','El botón redondo de arriba a la derecha graba un vídeo de hasta un minuto, con la imagen de la cámara y el sonido.','Saltar','Siguiente','Tocar','{n} de {m}'],
  pt:['Tocar','Suba e desça a mão direita para escolher a altura da nota. Junte qualquer dedo ao polegar e uma nota soa: cada dedo tem a sua, e várias notas podem soar ao mesmo tempo.',
    'Volume e reverberação','Mova a mão que toca para a esquerda ou a direita e o som fica mais baixo ou mais alto. Perto da câmera, menos reverberação; mais longe, mais.',
    'Efeitos','Mão esquerda: cada dedo é um efeito — delay, vibrato, trêmolo, brilho. Junte qualquer dedo ao polegar e mova para cima ou para baixo para mudar o efeito.',
    'Os botões','Tire as mãos do quadro: em cima aparecem a tonalidade e a escala, e embaixo, os outros ajustes.',
    'Seu vídeo','O botão redondo no canto superior direito grava um vídeo de até um minuto, com a imagem da câmera e o som.','Pular','Próximo','Tocar','{n} de {m}'],
  de:['Spielen','Heb und senk die rechte Hand, um die Tonhöhe zu wählen. Führe einen beliebigen Finger an den Daumen, und eine Note erklingt: Jeder Finger hat seine eigene Note, mehrere können zugleich klingen.',
    'Lautstärke und Hall','Beweg die spielende Hand nach links oder rechts, und der Klang wird leiser oder lauter. Nah an der Kamera weniger Hall, weiter weg mehr.',
    'Effekte','Linke Hand: Jeder Finger ist ein Effekt – Delay, Vibrato, Tremolo, Helligkeit. Führe einen beliebigen Finger an den Daumen und beweg ihn nach oben oder unten, um den Effekt zu ändern.',
    'Die Knöpfe','Nimm die Hände aus dem Bild: Oben erscheinen Tonart und Tonleiter, darunter die übrigen Einstellungen.',
    'Dein Clip','Der runde Knopf oben rechts nimmt einen Clip von bis zu einer Minute auf, mit Kamerabild und Ton.','Überspringen','Weiter','Spielen','{n} von {m}'],
  fr:['Jouer','Levez et baissez la main droite pour choisir la hauteur de la note. Joignez n’importe quel doigt au pouce et une note sonne : chaque doigt a la sienne, et plusieurs notes peuvent sonner ensemble.',
    'Volume et réverbération','Déplacez la main qui joue vers la gauche ou la droite : le son devient plus doux ou plus fort. Près de la caméra, moins de réverbération ; plus loin, davantage.',
    'Effets','Main gauche : chaque doigt est un effet — écho, vibrato, trémolo, brillance. Joignez n’importe quel doigt au pouce et montez ou descendez pour changer l’effet.',
    'Les boutons','Sortez les mains du cadre : en haut apparaissent la tonalité et la gamme, en dessous les autres réglages.',
    'Votre vidéo','Le bouton rond en haut à droite enregistre une vidéo d’une minute au plus, avec l’image de la caméra et le son.','Passer','Suivant','Jouer','{n} sur {m}'],
  it:['Suonare','Alza e abbassa la mano destra per scegliere l’altezza della nota. Unisci un dito qualsiasi al pollice e suona una nota: ogni dito ha la sua, e più note possono suonare insieme.',
    'Volume e riverbero','Sposta la mano che suona a sinistra o a destra e il suono diventa più piano o più forte. Vicino alla fotocamera meno riverbero, più lontano di più.',
    'Effetti','Mano sinistra: ogni dito è un effetto — delay, vibrato, tremolo, brillantezza. Unisci un dito qualsiasi al pollice e muovilo su o giù per cambiare l’effetto.',
    'I pulsanti','Togli le mani dall’inquadratura: in alto compaiono la tonalità e la scala, sotto le altre impostazioni.',
    'Il tuo video','Il pulsante rotondo in alto a destra registra un video fino a un minuto, con l’immagine della fotocamera e il suono.','Salta','Avanti','Suona','{n} di {m}'],
  ka:['დაკვრა','აწიეთ და დაწიეთ მარჯვენა ხელი — ასე აირჩევა ნოტის სიმაღლე. შეაერთეთ ნებისმიერი თითი ცერთან და ნოტა გაჟღერდება: ყოველ თითს თავისი ნოტა აქვს, რამდენიმე ნოტა შეიძლება ერთად ჟღერდეს.',
    'ხმა და რევერბი','დამკვრელი ხელი მარცხნივ ან მარჯვნივ — ხმა ჩუმდება ან ძლიერდება. კამერასთან ახლოს ნაკლები რევერბია, შორს — მეტი.',
    'ეფექტები','მარცხენა ხელი: ყოველი თითი ეფექტია — დილეი, ვიბრატო, ტრემოლო, სიკაშკაშე. შეაერთეთ ნებისმიერი თითი ცერთან და ამოძრავეთ ზემოთ ან ქვემოთ, რომ ეფექტი შეცვალოთ.',
    'ღილაკები','გაიტანეთ ხელები კადრიდან: ზემოთ გამოჩნდება ტონალობა და კილო, ქვემოთ — სხვა პარამეტრები.',
    'თქვენი ვიდეო','მრგვალი ღილაკი ზემოთ მარჯვნივ იწერს ვიდეოს წუთამდე — კამერის გამოსახულებით და ხმით.','გამოტოვება','შემდეგი','დაკვრა','{n} / {m}'],
};
/* LIGHT-6: the shared start messages (core keys) on Light's page, in all eight languages; English and Russian name Light's own button («Play») */
const K6=['load.model','load.warm','load.camera','load.error','cam.busy','cam.notfound','cam.denied','start.retry'];
const ROWS6={
  en:['Loading the hand-tracking model…','Warming up hand tracking…','Starting the camera…','Couldn’t start: {msg}. Check camera access and that the page is served over https.',
    'The camera is busy or not responding. Close Zoom and other apps that use the camera, then press Play again.','No camera found. Check that the camera is switched on and connected, then press Play again.',
    'Camera access is blocked for this page. Click the camera or lock icon at the left of the address bar, allow the camera, then press Play again.','Try again'],
  ru:['Загружаю модель распознавания рук…','Разогреваю распознавание рук…','Включаю камеру…','Не получилось: {msg}. Проверьте доступ к камере и что страница открыта по https.',
    'Камера занята или не отвечает. Закройте Zoom и другие программы, которые используют камеру, и нажмите «Играть» ещё раз.','Камера не найдена. Проверьте, что камера включена и подключена, и нажмите «Играть» ещё раз.',
    'Доступ к камере для этой страницы запрещён. Нажмите значок камеры или замка слева в адресной строке, разрешите камеру и нажмите «Играть» ещё раз.','Попробовать снова'],
  es:['Cargando el modelo de seguimiento de manos…','Preparando el seguimiento de manos…','Encendiendo la cámara…','No se pudo iniciar: {msg}. Revisa el acceso a la cámara y que la página se abra por https.',
    'La cámara está ocupada o no responde. Cierra Zoom y otras apps que usen la cámara y pulsa Tocar de nuevo.','No se encontró ninguna cámara. Comprueba que esté encendida y conectada y pulsa Tocar de nuevo.',
    'El acceso a la cámara está bloqueado para esta página. Pulsa el icono de la cámara o del candado a la izquierda de la barra de direcciones, permite la cámara y pulsa Tocar de nuevo.','Reintentar'],
  pt:['Carregando o modelo de rastreamento das mãos…','Preparando o rastreamento das mãos…','Ligando a câmera…','Não foi possível iniciar: {msg}. Verifique o acesso à câmera e se a página está em https.',
    'A câmera está ocupada ou não responde. Feche o Zoom e outros apps que usam a câmera e toque em Tocar de novo.','Nenhuma câmera encontrada. Verifique se está ligada e conectada e toque em Tocar de novo.',
    'O acesso à câmera está bloqueado nesta página. Toque no ícone da câmera ou do cadeado à esquerda da barra de endereço, permita a câmera e toque em Tocar de novo.','Tentar de novo'],
  de:['Das Handerkennungsmodell wird geladen…','Die Handerkennung wird vorbereitet…','Die Kamera startet…','Start nicht möglich: {msg}. Prüfe den Kamerazugriff und ob die Seite über https geöffnet ist.',
    'Die Kamera ist belegt oder reagiert nicht. Schließe Zoom und andere Apps, die die Kamera nutzen, und tippe noch einmal auf Spielen.','Keine Kamera gefunden. Prüfe, ob sie eingeschaltet und verbunden ist, und tippe noch einmal auf Spielen.',
    'Der Kamerazugriff ist für diese Seite gesperrt. Klicke links in der Adressleiste auf das Kamera- oder Schloss-Symbol, erlaube die Kamera und tippe noch einmal auf Spielen.','Erneut versuchen'],
  fr:['Chargement du modèle de suivi des mains…','Préparation du suivi des mains…','Démarrage de la caméra…','Démarrage impossible : {msg}. Vérifiez l’accès à la caméra et que la page est ouverte en https.',
    'La caméra est occupée ou ne répond pas. Fermez Zoom et les autres applications qui l’utilisent, puis appuyez de nouveau sur Jouer.','Aucune caméra trouvée. Vérifiez qu’elle est allumée et branchée, puis appuyez de nouveau sur Jouer.',
    'L’accès à la caméra est bloqué pour cette page. Cliquez sur l’icône de caméra ou de cadenas à gauche de la barre d’adresse, autorisez la caméra, puis appuyez de nouveau sur Jouer.','Réessayer'],
  it:['Caricamento del modello di riconoscimento delle mani…','Preparazione del riconoscimento delle mani…','Avvio della fotocamera…','Impossibile avviare: {msg}. Controlla l’accesso alla fotocamera e che la pagina sia aperta in https.',
    'La fotocamera è occupata o non risponde. Chiudi Zoom e le altre app che la usano, poi premi di nuovo Suona.','Nessuna fotocamera trovata. Controlla che sia accesa e collegata, poi premi di nuovo Suona.',
    'L’accesso alla fotocamera è bloccato per questa pagina. Fai clic sull’icona della fotocamera o del lucchetto a sinistra della barra degli indirizzi, consenti la fotocamera e premi di nuovo Suona.','Riprova'],
  ka:['იტვირთება ხელების ამოცნობის მოდელი…','მზადდება ხელების ამოცნობა…','ირთვება კამერა…','ვერ ჩაირთო: {msg}. შეამოწმეთ კამერაზე წვდომა და რომ გვერდი https-ით არის გახსნილი.',
    'კამერა დაკავებულია ან არ პასუხობს. დახურეთ Zoom და სხვა პროგრამები, რომლებიც კამერას იყენებს, და ისევ დააჭირეთ „დაკვრას“.','კამერა ვერ მოიძებნა. შეამოწმეთ, რომ ჩართული და მიერთებულია, და ისევ დააჭირეთ „დაკვრას“.',
    'ამ გვერდისთვის კამერაზე წვდომა დაბლოკილია. დააჭირეთ კამერის ან ბოქლომის ნიშანს მისამართის ზოლის მარცხნივ, დაუშვით კამერა და ისევ დააჭირეთ „დაკვრას“.','ხელახლა ცდა'],
};
/* LIGHT-8: the full-screen corner button */
const K7=['light.fs.enter','light.fs.exit'];
const ROWS7={
  en:['Full screen','Leave full screen'], ru:['Во весь экран','Выйти из полноэкранного режима'], es:['Pantalla completa','Salir de pantalla completa'],
  pt:['Tela cheia','Sair da tela cheia'], de:['Vollbild','Vollbild beenden'], fr:['Plein écran','Quitter le plein écran'],
  it:['Schermo intero','Esci da schermo intero'], ka:['მთელ ეკრანზე','მთელი ეკრანიდან გამოსვლა'],
};
/* LIGHT-9: the language picker's name, «Write to us», the iPhone home-screen card, the clip's mark */
const K8=['light.lang','light.feedback','light.card.home.t','light.card.home.b'];
const ROWS8={
  en:['Language','Write to us','Full screen on iPhone','Tap Share at the bottom of Safari, then «Add to Home Screen». Handsong then opens from the home screen without the browser’s bars.'],
  ru:['Язык','Написать нам','Во весь экран на iPhone','Нажмите «Поделиться» внизу Safari, затем «На экран „Домой“». Тогда Handsong откроется с экрана «Домой» без панелей браузера.'],
  es:['Idioma','Escríbenos','Pantalla completa en iPhone','Toca Compartir abajo en Safari y luego «Añadir a pantalla de inicio». Así Handsong se abre desde la pantalla de inicio sin las barras del navegador.'],
  pt:['Idioma','Fale conosco','Tela cheia no iPhone','Toque em Compartilhar na parte de baixo do Safari e depois em «Adicionar à Tela de Início». Assim o Handsong abre da Tela de Início sem as barras do navegador.'],
  de:['Sprache','Schreib uns','Vollbild auf dem iPhone','Tippe in Safari unten auf Teilen und dann auf «Zum Home-Bildschirm». Dann öffnet sich Handsong vom Home-Bildschirm ohne die Leisten des Browsers.'],
  fr:['Langue','Nous écrire','Plein écran sur iPhone','Touchez Partager en bas de Safari, puis « Sur l’écran d’accueil ». Handsong s’ouvre alors depuis l’écran d’accueil, sans les barres du navigateur.'],
  it:['Lingua','Scrivici','Schermo intero su iPhone','Tocca Condividi in basso in Safari, poi «Aggiungi alla schermata Home». Così Handsong si apre dalla schermata Home senza le barre del browser.'],
  ka:['ენა','მოგვწერეთ','მთელ ეკრანზე iPhone-ზე','Safari-ში ქვემოთ დააჭირეთ „გაზიარებას“, შემდეგ — „მთავარ ეკრანზე დამატებას“. ასე Handsong მთავარი ეკრანიდან ბრაუზერის ზოლების გარეშე გაიხსნება.'],
};
/* LIGHT-10: the new-version line */
const K9=['light.update.ready'];
const ROWS9={ en:['A new version is ready — tap to update'], ru:['Готова новая версия — нажмите, чтобы обновить'], es:['Hay una versión nueva — toca para actualizar'],
  pt:['Há uma versão nova — toque para atualizar'], de:['Eine neue Version ist da — zum Aktualisieren tippen'], fr:['Une nouvelle version est prête — touchez pour mettre à jour'],
  it:['È pronta una nuova versione — tocca per aggiornare'], ka:['ახალი ვერსია მზადაა — შეეხეთ განსაახლებლად'] };
/* LIGHT-19: the tip after a song link set Light up */
const K10=['light.song','light.songStart','light.install','light.offline.dl','light.offline.ok'];
const ROWS10={ en:['Set up for «{song}»','Play «{song}» — everything is set up','Install Handsong','Saving for use without the internet: {done} of {total} MB','Ready — Handsong now works without the internet'],
  ru:['Настроено для «{song}»','Сыграйте «{song}» — всё уже настроено','Установить Handsong','Сохраняю для работы без интернета: {done} из {total} МБ','Готово — Handsong работает без интернета'],
  es:['Preparado para «{song}»','Toca «{song}» — todo está listo','Instalar Handsong','Guardando para usar sin internet: {done} de {total} MB','Listo: Handsong ya funciona sin internet'],
  pt:['Preparado para «{song}»','Toque «{song}» — tudo já está pronto','Instalar o Handsong','Salvando para usar sem internet: {done} de {total} MB','Pronto: o Handsong já funciona sem internet'],
  de:['Eingestellt für «{song}»','Spiele «{song}» — alles ist eingestellt','Handsong installieren','Wird für die Nutzung ohne Internet gespeichert: {done} von {total} MB','Fertig – Handsong funktioniert jetzt ohne Internet'],
  fr:['Réglé pour «{song}»','Jouez «{song}» — tout est réglé','Installer Handsong','Enregistrement pour une utilisation hors ligne : {done} sur {total} Mo','Prêt — Handsong fonctionne maintenant hors ligne'],
  it:['Impostato per «{song}»','Suona «{song}» — è già tutto pronto','Installa Handsong','Salvataggio per l’uso senza internet: {done} di {total} MB','Pronto: Handsong ora funziona senza internet'],
  ka:['მომზადებულია: «{song}»','დაუკარით «{song}» — ყველაფერი მზადაა','Handsong-ის დაყენება','ინახება ინტერნეტის გარეშე გამოსაყენებლად: {done} / {total} მბ','მზადაა — Handsong ახლა ინტერნეტის გარეშე მუშაობს'] };
/* LIGHT-30: the in-play lesson (learn.js) */
const K11=['light.learn.raiseR','light.learn.raiseL','light.learn.raise.b','light.learn.pinch','light.learn.pinch.b','light.learn.fingers','light.learn.f0','light.learn.f1','light.learn.f2','light.learn.f3','light.learn.height','light.learn.height.b','light.learn.ok','light.learn.done','light.learn.done.b','light.learn.h.back','light.learn.h.back.b','light.learn.h.whole','light.learn.h.whole.b','light.learn.h.closer','light.learn.h.closer.b','light.learn.h.other','light.learn.h.other.b','light.learn.h.nohand','light.learn.h.nohand.b','light.learn.h.near','light.learn.h.near.b'];
const ROWS11={
  en:['Raise your right hand','Raise your left hand','Palm to the camera','Touch two fingers together','Thumb and index finger: a note sounds','Next finger, higher note','Now the index finger','Now the middle finger','Now the ring finger','Now the little finger','Higher hand, higher note','Fingers together, move up and down','Yes!','You are playing!','Shall I show the volume, the effects and the settings?','A little farther from the camera','The whole hand must be seen','Move your hand into the picture','The whole hand must be seen','A little closer to the camera','Your hand looks too small','The other hand, please','The other hand plays the notes','I can’t see your hand yet','Hold it up in front of the camera','A little closer','The fingertips must touch'],
  ru:['Поднимите правую руку','Поднимите левую руку','Ладонью к камере','Соедините два пальца','Большой и указательный — зазвучит нота','Следующий палец — выше звук','Теперь указательный','Теперь средний','Теперь безымянный','Теперь мизинец','Выше рука — выше нота','Соедините пальцы и ведите руку вверх и вниз','Получилось!','Вы играете!','Показать громкость, эффекты и настройки?','Чуть дальше от камеры','Должна быть видна вся ладонь','Верните руку в кадр','Должна быть видна вся ладонь','Чуть ближе к камере','Рука пока слишком далеко','Другую руку, пожалуйста','Ноты играет другая рука','Пока не вижу вашу руку','Поднимите её перед камерой','Ещё ближе','Кончики пальцев должны коснуться'],
  es:['Levanta la mano derecha','Levanta la mano izquierda','Con la palma hacia la cámara','Junta dos dedos','El pulgar y el índice: sonará una nota','Dedo siguiente, nota más aguda','Ahora el índice','Ahora el corazón','Ahora el anular','Ahora el meñique','Mano más alta, nota más aguda','Junta los dedos y sube y baja la mano','¡Bien!','¡Ya estás tocando!','¿Te muestro el volumen, los efectos y los ajustes?','Un poco más lejos de la cámara','Debe verse toda la mano','Vuelve a meter la mano en el encuadre','Debe verse toda la mano','Un poco más cerca de la cámara','La mano se ve muy pequeña','La otra mano, por favor','Las notas las toca la otra mano','Aún no veo tu mano','Levántala delante de la cámara','Un poco más cerca','Las puntas de los dedos deben tocarse'],
  pt:['Levante a mão direita','Levante a mão esquerda','Com a palma para a câmera','Junte dois dedos','O polegar e o indicador: uma nota soa','Dedo seguinte, nota mais aguda','Agora o indicador','Agora o médio','Agora o anelar','Agora o mindinho','Mão mais alta, nota mais aguda','Junte os dedos e mova a mão para cima e para baixo','Isso!','Você está tocando!','Quer ver o volume, os efeitos e os ajustes?','Um pouco mais longe da câmera','A mão inteira precisa aparecer','Traga a mão de volta para a imagem','A mão inteira precisa aparecer','Um pouco mais perto da câmera','A mão parece muito pequena','A outra mão, por favor','Quem toca as notas é a outra mão','Ainda não vejo sua mão','Levante-a diante da câmera','Um pouco mais perto','As pontas dos dedos precisam se tocar'],
  de:['Heb die rechte Hand','Heb die linke Hand','Handfläche zur Kamera','Führe zwei Finger zusammen','Daumen und Zeigefinger: ein Ton erklingt','Nächster Finger, höherer Ton','Jetzt der Zeigefinger','Jetzt der Mittelfinger','Jetzt der Ringfinger','Jetzt der kleine Finger','Höhere Hand, höherer Ton','Finger zusammen, Hand auf und ab bewegen','Ja!','Du spielst!','Lautstärke, Effekte und Einstellungen zeigen?','Etwas weiter weg von der Kamera','Die ganze Hand muss zu sehen sein','Bring die Hand zurück ins Bild','Die ganze Hand muss zu sehen sein','Etwas näher zur Kamera','Deine Hand ist zu klein im Bild','Bitte die andere Hand','Die Töne spielt die andere Hand','Ich sehe deine Hand noch nicht','Halte sie vor die Kamera','Noch etwas näher','Die Fingerspitzen müssen sich berühren'],
  fr:['Levez la main droite','Levez la main gauche','La paume vers la caméra','Joignez deux doigts','Le pouce et l’index : une note sonne','Doigt suivant, note plus aiguë','Maintenant l’index','Maintenant le majeur','Maintenant l’annulaire','Maintenant l’auriculaire','Main plus haute, note plus aiguë','Joignez les doigts, montez et descendez la main','Oui !','Vous jouez !','Voir le volume, les effets et les réglages ?','Un peu plus loin de la caméra','Toute la main doit être visible','Ramenez la main dans l’image','Toute la main doit être visible','Un peu plus près de la caméra','Votre main paraît trop petite','L’autre main, s’il vous plaît','C’est l’autre main qui joue les notes','Je ne vois pas encore votre main','Levez-la devant la caméra','Encore plus près','Le bout des doigts doit se toucher'],
  it:['Alza la mano destra','Alza la mano sinistra','Con il palmo verso la fotocamera','Unisci due dita','Pollice e indice: suona una nota','Dito successivo, nota più acuta','Ora l’indice','Ora il medio','Ora l’anulare','Ora il mignolo','Mano più in alto, nota più acuta','Unisci le dita e muovi la mano su e giù','Sì!','Stai suonando!','Ti mostro il volume, gli effetti e le impostazioni?','Un po’ più lontano dalla fotocamera','Si deve vedere tutta la mano','Riporta la mano nell’inquadratura','Si deve vedere tutta la mano','Un po’ più vicino alla fotocamera','La mano sembra troppo piccola','L’altra mano, per favore','Le note le suona l’altra mano','Non vedo ancora la tua mano','Alzala davanti alla fotocamera','Ancora un po’','Le punte delle dita devono toccarsi'],
  ka:['ასწიეთ მარჯვენა ხელი','ასწიეთ მარცხენა ხელი','ხელისგული კამერისკენ','შეაერთეთ ორი თითი','ცერი და საჩვენებელი — გაისმება ნოტა','შემდეგი თითი — უფრო მაღალი ბგერა','ახლა საჩვენებელი','ახლა შუა თითი','ახლა არათითი','ახლა ნეკი','რაც მაღლაა ხელი, მით მაღალია ნოტა','შეაერთეთ თითები და ამოძრავეთ ხელი ზევით-ქვევით','გამოვიდა!','თქვენ უკრავთ!','გაჩვენოთ ხმის სიძლიერე, ეფექტები და პარამეტრები?','ცოტა შორს კამერისგან','მთელი ხელი უნდა ჩანდეს','დააბრუნეთ ხელი კადრში','მთელი ხელი უნდა ჩანდეს','ცოტა ახლოს კამერასთან','ხელი ძალიან პატარა ჩანს','მეორე ხელი, გთხოვთ','ნოტებს მეორე ხელი უკრავს','ჯერ ვერ ვხედავ თქვენს ხელს','ასწიეთ ის კამერის წინ','კიდევ უფრო ახლოს','თითების წვერები უნდა შეეხოს ერთმანეთს'],
};
/* LIGHT-31: its second part */
const K12=['light.learn.volumeR','light.learn.volumeL','light.learn.volume.b','light.learn.reverb','light.learn.reverb.b','light.learn.effectsL','light.learn.effectsR','light.learn.effects.b','light.learn.fxmore','light.learn.fxmore.b','light.learn.menu','light.learn.menu.b','light.learn.menu2','light.learn.menu2.b','light.learn.more','light.learn.m.key','light.learn.m.scale','light.learn.m.timbre','light.learn.m.hands','light.learn.m.cam','light.learn.m.sens','light.learn.m.rec'];
const ROWS12={
  en:['Right is louder, left is softer','Left is louder, right is softer','Hold a note and move your hand sideways','Farther away, more echo','Hold a note, move your hand nearer and farther','Left hand: effects','Right hand: effects','Thumb and index finger, then up: the delay','Try the other fingers','Vibrato, tremolo, brightness: up or down','Take your hands away','The settings will appear','The settings','Tap anywhere to finish','More','Key and tuning','Scale','The sound','What each hand does','Switch the camera','Sensitivity','Record a clip'],
  ru:['Вправо — громче, влево — тише','Влево — громче, вправо — тише','Держите ноту и ведите руку в стороны','Дальше от камеры — больше эха','Держите ноту, двигайте руку ближе и дальше','Левая рука — эффекты','Правая рука — эффекты','Большой и указательный вместе, потом вверх: дилей','Попробуйте другие пальцы','Вибрато, тремоло, яркость: вверх или вниз','Уберите руки из кадра','Появятся настройки','Это настройки','Коснитесь экрана, чтобы закончить','Дальше','Тональность и строй','Лад','Звук','Что делает каждая рука','Сменить камеру','Чувствительность','Записать ролик'],
  es:['A la derecha más fuerte, a la izquierda más suave','A la izquierda más fuerte, a la derecha más suave','Mantén una nota y mueve la mano hacia los lados','Más lejos, más eco','Mantén una nota, acerca y aleja la mano','Mano izquierda: efectos','Mano derecha: efectos','Pulgar e índice juntos, luego arriba: el delay','Prueba los otros dedos','Vibrato, trémolo, brillo: arriba o abajo','Saca las manos del encuadre','Aparecerán los ajustes','Los ajustes','Toca la pantalla para terminar','Más','Tonalidad y afinación','Escala','El sonido','Qué hace cada mano','Cambiar la cámara','Sensibilidad','Grabar un vídeo'],
  pt:['Para a direita mais forte, para a esquerda mais suave','Para a esquerda mais forte, para a direita mais suave','Segure uma nota e mova a mão para os lados','Mais longe, mais eco','Segure uma nota, aproxime e afaste a mão','Mão esquerda: efeitos','Mão direita: efeitos','Polegar e indicador juntos, depois para cima: o delay','Experimente os outros dedos','Vibrato, trémolo, brilho: para cima ou para baixo','Tire as mãos da imagem','Os ajustes vão aparecer','Os ajustes','Toque na tela para terminar','Mais','Tonalidade e afinação','Escala','O som','O que cada mão faz','Trocar a câmera','Sensibilidade','Gravar um vídeo'],
  de:['Rechts lauter, links leiser','Links lauter, rechts leiser','Halte einen Ton und bewege die Hand zur Seite','Weiter weg, mehr Hall','Halte einen Ton, Hand näher und weiter weg','Linke Hand: Effekte','Rechte Hand: Effekte','Daumen und Zeigefinger zusammen, dann hoch: das Delay','Probiere die anderen Finger','Vibrato, Tremolo, Helligkeit: hoch oder runter','Nimm die Hände aus dem Bild','Die Einstellungen erscheinen','Die Einstellungen','Tippe irgendwo, um fertig zu sein','Weiter','Tonart und Stimmung','Tonleiter','Der Klang','Was jede Hand tut','Kamera wechseln','Empfindlichkeit','Clip aufnehmen'],
  fr:['À droite plus fort, à gauche plus doux','À gauche plus fort, à droite plus doux','Tenez une note et déplacez la main de côté','Plus loin, plus d’écho','Tenez une note, approchez et éloignez la main','Main gauche : les effets','Main droite : les effets','Pouce et index ensemble, puis vers le haut : le delay','Essayez les autres doigts','Vibrato, trémolo, brillance : vers le haut ou le bas','Retirez vos mains de l’image','Les réglages vont apparaître','Les réglages','Touchez l’écran pour terminer','Suite','Tonalité et accord','Gamme','Le son','Le rôle de chaque main','Changer de caméra','Sensibilité','Enregistrer un clip'],
  it:['A destra più forte, a sinistra più piano','A sinistra più forte, a destra più piano','Tieni una nota e muovi la mano di lato','Più lontano, più eco','Tieni una nota, avvicina e allontana la mano','Mano sinistra: gli effetti','Mano destra: gli effetti','Pollice e indice insieme, poi in su: il delay','Prova le altre dita','Vibrato, tremolo, brillantezza: su o giù','Togli le mani dall’inquadratura','Appariranno le impostazioni','Le impostazioni','Tocca lo schermo per finire','Avanti','Tonalità e intonazione','Scala','Il suono','Cosa fa ogni mano','Cambia fotocamera','Sensibilità','Registra un video'],
  ka:['მარჯვნივ — ხმამაღლა, მარცხნივ — ჩუმად','მარცხნივ — ხმამაღლა, მარჯვნივ — ჩუმად','შეაჩერეთ ნოტა და ამოძრავეთ ხელი გვერდებზე','კამერისგან შორს — მეტი ექო','შეაჩერეთ ნოტა, მიაახლოეთ და დააშორეთ ხელი','მარცხენა ხელი — ეფექტები','მარჯვენა ხელი — ეფექტები','ცერი და საჩვენებელი ერთად, მერე ზევით: დილეი','სცადეთ სხვა თითებიც','ვიბრატო, ტრემოლო, სიკაშკაშე: ზევით ან ქვევით','გაიყვანეთ ხელები კადრიდან','გამოჩნდება პარამეტრები','ეს პარამეტრებია','შეეხეთ ეკრანს დასასრულებლად','შემდეგ','ტონალობა და წყობა','კილო','ხმა','რას აკეთებს თითო ხელი','კამერის შეცვლა','მგრძნობელობა','ვიდეოს ჩაწერა'],
};
const PARTS=[[K,ROWS],[K2,ROWS2],[K3,ROWS3],[K4,ROWS4],[K5,ROWS5],[K6,ROWS6],[K7,ROWS7],[K8,ROWS8],[K9,ROWS9],[K10,ROWS10],[K11,ROWS11],[K12,ROWS12]];
export const LIGHT_TEXTS=Object.freeze(Object.fromEntries(Object.keys(ROWS).map(lang=>{
  for(const [keys,rows] of PARTS) if(!rows[lang] || rows[lang].length!==keys.length) throw new Error('[light] texts: '+lang+' is incomplete');
  return [lang, Object.freeze(Object.assign({}, ...PARTS.map(([keys,rows])=>Object.fromEntries(keys.map((k,i)=>[k, rows[lang][i]])))))]; })));
langsAdd(Object.keys(LIGHT_TEXTS));
for(const [lang, T] of Object.entries(LIGHT_TEXTS)) Object.assign(DICTS[lang], T);
