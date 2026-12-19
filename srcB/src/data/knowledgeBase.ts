import { normalizeSearchText } from '../lib/search';

export interface KnowledgeBaseEntry {
  id: string;
  topic: string;
  titleFr: string;
  answerFr: string;
  titleDarija: string;
  answerDarija: string;
  answerDarijaLat: string;
  answerEn: string;
  keywords: string[];
}

export const KRIL_KNOWLEDGE_BASE: KnowledgeBaseEntry[] = [
  {
    id: 'how_to_rent',
    topic: 'Louer du matériel',
    titleFr: 'Comment louer du matériel sur KriL',
    answerFr:
      'Choisissez votre ville et vos dates (1 à 90 jours) sur une fiche équipement, ajoutez l’article à votre demande et validez avec votre nom et téléphone marocain (05/06/07/+212). Une seule demande concerne un seul propriétaire ; le stock se bloque dès l’envoi.',
    titleDarija: 'كيفاش تكري الماتريال فـ KriL',
    answerDarija:
      'ختار المدينة والتواريخ (من 1 حتى لـ 90 يوم) فصفحة الماتريال، زيدو لطلب الكراء وعمر الاسم ورقم التليفون المغربي ديالك (05/06/07/+212). كل طلب كيكون من عند مالك واحد فقط، والستوك كيتحجز فالحين ملي كتصيفط الطلب.',
    answerDarijaLat:
      'Khtar lmdina w l-ayam (men 1 tal 90 youm) f la fiche dyal l-matériel, zidou l talab w 3emmer smiya w nmra d tilifoun mghribi (05/06/07/+212). Kolla talab kaykoun m3a moul chi wa7ed, w stock kayt7jez direct.',
    answerEn:
      'Pick your Moroccan city and dates (1 to 90 days) on a listing, add the gear to your booking request, and confirm with your Moroccan phone number (05/06/07/+212). Each request covers one owner and reserves stock right away.',
    keywords: [
      'louer',
      'comment louer',
      'reserver',
      'reservation',
      'demande',
      'panier',
      'كيفاش نكري',
      'بغيت نكري',
      'طريقة الكراء',
      'حجز',
      'kifach nkri',
      'bghit nkri',
      'reserver',
      'how to rent',
      'book',
    ],
  },
  {
    id: 'how_to_list',
    topic: 'Publier une annonce',
    titleFr: 'Comment mettre son matériel en location',
    answerFr:
      'Connectez-vous (e-mail ou Google), cliquez sur « Louer mon matériel », suivez l’assistant en 3 étapes (infos & ville, tarif/caution en MAD et stock, puis jusqu’à 5 photos compressées automatiquement). La publication est 100 % gratuite et vous pouvez mettre une annonce en pause ou modifier le stock à tout moment.',
    titleDarija: 'كيفاش تحط الماتريال ديالك للكراء',
    answerDarija:
      'سجل الدخول (بالإيميل ولا Google)، كليكي على « كري الماتريال ديالك » وتبع 3 مراحل ساهلين: المعلومات والمدينة، ثمن اليوم والضمانة بالدرهم والستوك، ومن بعد حتى لـ 5 تصاور كيتضغطو أوتوماتيكيا. النشر فابور 100% وتقدر توقف الإعلان مؤقتاً فوقاش ما بغيتي.',
    answerDarijaLat:
      'Dkhol b email wla Google, cliki 3la "Louer mon matériel" w tba3 3 étapes: smiya w lmdina, taman/damane b MAD w stock, w tal 5 tssawer. Nachr fabor 100% w tqder t-pausi l-annonce fo9ma bghiti.',
    answerEn:
      'Sign in with email or Google, click "List your gear", and follow the 3-step wizard (details & city, daily rate/deposit in MAD & stock, and up to 5 auto-compressed photos). Listing is 100% free and you can pause or edit stock anytime.',
    keywords: [
      'publier',
      'annonce',
      'mettre en location',
      'proprietaire',
      'louer mon materiel',
      'نحط ماتريال',
      'نشر إعلان',
      'نعرض للكراء',
      'كيفاش نحط',
      'n7et materiel',
      'annonce',
      'list gear',
      'owner',
    ],
  },
  {
    id: 'caution_rules',
    topic: 'Caution remboursable',
    titleFr: 'Comment fonctionne la caution en MAD',
    answerFr:
      'Chaque annonce fixe une caution remboursable en MAD selon la valeur du matériel. Elle est vérifiée lors de la remise en main propre et restituée à 100 % au retour intact après contrôle contradictoire ; en cas de dommage, le dossier passe « À vérifier » et seule la réparation réelle convenue est retenue.',
    titleDarija: 'كيفاش كتخدم الضمانة (Caution) بالدرهم',
    answerDarija:
      'كل إعلان كيحدد مبلغ الضمانة بالدرهم حسب قيمة الماتريال. كتتأكد عند التسليم يد بيد، وكتّرجع ليك كاملة 100% غير يرجع الماتريال سليم من بعد المعاينة بجوج. إلا وقع شي عطب، الطلب كيولي « À vérifier » وكيتقتطع غير قد الإصلاح الحقيقي المتفق عليه.',
    answerDarijaLat:
      'Kolla annonce fiha damane b MAD 7ssab l9ima dyal l-matériel. Kat-t2akked 3nd taslim yad b yad w kat-trje3 100% mli kayrje3 l-matériel slem; ila kan chi dommage, kaytqtte3 ghir qed l-isli7 l-7aqiqi.',
    answerEn:
      'Every listing displays a refundable security deposit in MAD. It is verified at in-person handoff and refunded 100% once the gear returns intact; if damage occurs, the booking moves to inspection and only agreed repair costs apply.',
    keywords: [
      'caution',
      'garantie',
      'depot',
      'remboursement caution',
      'ضمانة',
      'الضمانة',
      'تأمين',
      'damane',
      'daman',
      'kafala',
      'deposit',
      'security deposit',
    ],
  },
  {
    id: 'cancellation_refunds',
    topic: 'Annulation & remboursements',
    titleFr: 'Annulation et remboursements (mode démo)',
    answerFr:
      'Le locataire peut annuler une demande depuis « Mon compte » tant qu’elle est « En attente » ou « Confirmée » (avant la remise) : le stock est aussitôt libéré et les paiements par passerelle démo passent automatiquement au statut « Remboursé (démo) ». Le propriétaire peut également refuser une demande en attente.',
    titleDarija: 'إلغاء الحجز واسترجاع الفلوس (الوضع التجريبي)',
    answerDarija:
      'المكتري يقدر يلغي الطلب من « حسابي » مادام باقي « En attente » ولا « Confirmée » (قبل التسليم): الستوك كيرجع يتفتح فالحين، وأي أداء عبر البوابة التجريبية كيرجع لحالة « مرجع (تجريبي) ». حتى المالك يقدر يرفض طلب باقي كيتسنا التأكيد.',
    answerDarijaLat:
      'Lmektri yqder yannuli talab men "Mon compte" madem ba9i En attente wla Confirmée (9bel taslim): stock kayrje3 direct w paiement démo kaywlli Remboursé (démo).',
    answerEn:
      'Renters can cancel a booking from "My Account" while it is Pending or Confirmed (before handoff): stock is immediately released and demo gateway payments switch to Refunded (demo). Owners can also decline pending requests.',
    keywords: [
      'annuler',
      'annulation',
      'rembourser',
      'remboursement',
      'refuser',
      'لغي',
      'إلغاء',
      'نلغي',
      'استرجاع',
      'نرجع فلوسي',
      'annuli',
      'lghi',
      'cancel',
      'refund',
    ],
  },
  {
    id: 'payment_methods',
    topic: 'Paiement (espèces / démo)',
    titleFr: 'Modes de paiement acceptés (espèces & carte démo)',
    answerFr:
      'Par défaut, le règlement se fait en espèces à la remise en main propre (aucune commission bancaire en ligne). KriL propose aussi une passerelle carte de démonstration académique (sans débit bancaire réel) permettant de simuler une pré-autorisation ou un paiement test.',
    titleDarija: 'طرق الأداء (كاش / بطاقة تجريبية)',
    answerDarija:
      'الأداء الافتراضي فـ KriL كيكون كاش عند الاستلام يد بيد بلا اقتطاع بنكي. كاينة حتى بوابة أداء تجريبية بالبطاقة (خاصة بالمشروع الأكاديمي بلا سحب حقيقي) باش تجرب الدفع المسبق.',
    answerDarijaLat:
      'L-khlas par défaut kaykoun cash 3nd taslim yad b yad bla ta chi iqtita3. Kayna hta wa7ed l-passerelle carte démo (akademiya, bla s7ab 7aqiqi) bach tjerreb paiement.',
    answerEn:
      'By default, payment is cash upon in-person handoff with zero online fees. KriL also offers an academic demo card gateway (no real bank charges) to simulate pre-authorization or test payment.',
    keywords: [
      'paiement',
      'payer',
      'cash',
      'especes',
      'carte',
      'demo',
      'remise',
      'أداء',
      'اداء',
      'خلاص',
      'خلص',
      'نخلص',
      'كاش',
      'بطاقة',
      'flous',
      'khlas',
      'nkhallas',
      'khalas',
      'payment',
      'pay',
    ],
  },
  {
    id: 'duration_discounts',
    topic: 'Remises longue durée',
    titleFr: 'Remises automatiques selon la durée',
    answerFr:
      'KriL applique automatiquement une remise de -10 % pour toute location de 7 à 29 jours, et de -20 % à partir de 30 jours (jusqu’à 90 jours max). La remise s’applique sur le tarif de location en MAD, jamais sur la caution qui reste fixe et remboursable.',
    titleDarija: 'التخفيضات الأوتوماتيكية على المدة الطويلة',
    answerDarija:
      'KriL كيطبق أوتوماتيكيا تخفيض -10% على أي كراء من 7 حتى لـ 29 يوم، و -20% ابتداءً من 30 يوم (حتى لـ 90 يوم كحد أقصى). التخفيض كيتحسب غير على ثمن الكراء، أما الضمانة كتبقى ثابتة وكتّرجع كاملة.',
    answerDarijaLat:
      'KriL kaydir automatiquement remise -10% men 7 tal 29 youm, w -20% men 30 youm lfoq (tal 90 youm max). Takhfid 3la taman d kira, ama damane katbqa tabta w katrje3.',
    answerEn:
      'KriL automatically applies -10% on rentals of 7–29 days and -20% for 30+ days (up to 90 days max). Discounts apply to the rental fee in MAD, while the refundable deposit stays unchanged.',
    keywords: [
      'remise',
      'reduction',
      'discount',
      'promo',
      'semaine',
      'mois',
      'تخفيض',
      'تخفيضات',
      'نقص',
      'سيمانة',
      'شهر',
      'takhfid',
      'remise',
      'promo',
      'longue duree',
    ],
  },
  {
    id: 'disputes',
    topic: 'Litiges & médiation',
    titleFr: 'Ouvrir un litige en cas de problème',
    answerFr:
      'Si un matériel est endommagé, manquant, non conforme ou en cas de désaccord sur la caution, le locataire ou le propriétaire peut ouvrir un litige depuis son espace réservations. La réservation passe en examen et l’équipe d’administration KriL arbitre le dossier et le statut de la caution.',
    titleDarija: 'كيفاش تفتح نزاع إلا وقع مشكل',
    answerDarija:
      'إلا كان الماتريال مهرس، ناقص، ماشي بحال الإعلان ولا وقع خلاف على الضمانة، سواء المكتري ولا المالك يقدر يفتح نزاع من صفحة الطلبات ديالو. الملف كيتحول للمراجعة وإدارة KriL كتدخل للوساطة وتحديد مصير الضمانة.',
    answerDarijaLat:
      'Ila kan l-matériel mherres wla naqes wla mouchkil f damane, lmektri wla moul chi yqder yfta7 litige men saf7a d talabat. L-idara d KriL kat-tdakhel bach t7ell l-mouchkil.',
    answerEn:
      'If gear is damaged, missing, not as described, or if there is a deposit disagreement, either party can open a dispute from their bookings page. KriL moderators review the case and decide deposit release or partial hold.',
    keywords: [
      'litige',
      'probleme',
      'casse',
      'retard',
      'arbitrage',
      'moderation',
      'نزاع',
      'مشكل',
      'تهرس',
      'عطب',
      'شكاية',
      'litige',
      'mouchkil',
      'dispute',
      'damage',
    ],
  },
  {
    id: 'reviews',
    topic: 'Avis & notes',
    titleFr: 'Laisser ou modifier un avis vérifié',
    answerFr:
      'Une fois la location marquée « Terminée », le locataire peut noter séparément le matériel et le propriétaire (1 à 5 étoiles + commentaire). L’avis reste modifiable pendant 24 heures après sa publication.',
    titleDarija: 'التقييمات والنجوم وتعديل التقييم خلال 24 ساعة',
    answerDarija:
      'غير كيسالي الكراء وياخد حالة « Terminée »، المكتري يقدر يعطي نجمات للماتريال وللمالك بوحدهم (من 1 لـ 5 مع تعليق). وتقدر تعدّل التقييم ديالك خلال 24 ساعة من بعد النشر.',
    answerDarijaLat:
      'Mli kaytsala lkria (Terminée), lmektri yqder yqayyem l-matériel w moul chi b njmat (1 tal 5 + ta3liq). W yqder ybeddel t-taqyim f khilal 24 sa3a.',
    answerEn:
      'Once a booking is Completed, the renter can rate both the equipment and the owner (1–5 stars + comment). Reviews can be edited within 24 hours of posting.',
    keywords: [
      'avis',
      'note',
      'etoile',
      'evaluation',
      'commentaire',
      'تقييم',
      'تقييمات',
      'نجوم',
      'تعليق',
      'ta9yim',
      'avis',
      'review',
      'rating',
    ],
  },
  {
    id: 'verification_badge',
    topic: 'Badge Vérifié (CIN)',
    titleFr: 'Obtenir le badge Vérifié avec la CIN',
    answerFr:
      'Depuis « Mon compte », vous pouvez soumettre votre numéro de CIN et une photo recto nette. Les justificatifs sont consultables uniquement par les administrateurs habilités pour valider le badge « Vérifié », jamais affichés publiquement.',
    titleDarija: 'كيفاش تاخد شارة « موثق » بـ لاكارط (CIN)',
    answerDarija:
      'من « حسابي »، تقدر تصيفط رقم لاكارط الوطنية (CIN) مع صورة واضحة للواجهة الأمامية. هاد الوثائق كيشوفوهم غير مسؤولي KriL بوحدهم باش يفعلو ليك شارة « موثق »، وما عمرهم ما كيبانو للعموم.',
    answerDarijaLat:
      'Men "Mon compte", tssefet nmra d la CIN w tswira wad7a. L-idara bo7dha kat-choufha bach t3tik badge "Vérifié", w ma katban l hta wa7ed akhor.',
    answerEn:
      'From "My Account", you can submit your Moroccan CIN number and a clear front photo. Documents are restricted strictly to authorized KriL admins to grant the "Verified" badge and are never shown publicly.',
    keywords: [
      'cin',
      'verifie',
      'badge',
      'identite',
      'carte nationale',
      'توثيق',
      'موثق',
      'لاكارط',
      'بطاقة وطنية',
      'lakart',
      'cin',
      'mwata9',
      'verifie',
      'badge',
      'verification',
    ],
  },
  {
    id: 'notifications',
    topic: 'Notifications',
    titleFr: 'Alertes dans l’app et préférences e-mail',
    answerFr:
      'La cloche en haut de page signale en temps réel les nouvelles demandes, confirmations, messages et décisions de modération. Vous pouvez activer ou couper les alertes in-app, les récapitulatifs e-mail, les mises à jour de statut et les alertes chat depuis « Mon compte ».',
    titleDarija: 'الإشعارات والتنبيهات فالإيميل والتطبيق',
    answerDarija:
      'الجرس اللي لفوق كيعلمك فالحين بكل طلب جديد، تأكيد، ميساج فالشات ولا قرار د الإدارة. وتقدر تحكم فالإشعارات داخل التطبيق ولا عبر الإيميل من صفحة « حسابي ».',
    answerDarijaLat:
      'L-jarras lfoq kay3elmek direct b talabat jdad, confirmation, w messages. Tqder tbeddel l-i3dadat d notifications w email men "Mon compte".',
    answerEn:
      'The top notification bell alerts you in real time about bookings, confirmations, chat messages, and moderation updates. You can toggle in-app and email preferences anytime in "My Account".',
    keywords: [
      'notification',
      'alerte',
      'email',
      'cloche',
      'preferences',
      'إشعارات',
      'تنبيهات',
      'جرس',
      'إيميل',
      'notif',
      'notifications',
      'alerts',
    ],
  },
  {
    id: 'chat_and_whatsapp',
    topic: 'Messagerie & WhatsApp',
    titleFr: 'Chat de réservation et déblocage WhatsApp',
    answerFr:
      'Chaque demande possède une messagerie intégrée entre locataire et propriétaire (avec option de blocage en cas d’abus) pour fixer le lieu et l’heure de remise. Le numéro WhatsApp privé reste masqué et se débloque uniquement une fois la réservation confirmée (« Confirmée »).',
    titleDarija: 'المحادثة وتفعيل رقم WhatsApp',
    answerDarija:
      'كل طلب عندو شات داخلي بين المكتري والمالك (مع إمكانية الحظر إلا كان شي إزعاج) باش تتافقو على بلاصة وساعة الاستلام. رقم WhatsApp الخاص كيبقى مخبي وما كيتحل غير من بعد ما يتأكد الطلب (« Confirmée »).',
    answerDarijaLat:
      'Kolla talab 3ndo chat dakheli bin lmektri w moul chi bach t-taf9o 3la lwaqt w l-blasa. Nmra d WhatsApp katbqa mkhbiya w kat-t7ell ghir mli kayt2akked talab.',
    answerEn:
      'Every booking includes an in-app chat (with user blocking) to coordinate pickup time and location. Private WhatsApp numbers stay hidden and unlock only after the booking is Confirmed.',
    keywords: [
      'chat',
      'message',
      'messagerie',
      'whatsapp',
      'contacter',
      'bloquer',
      'telephone',
      'شات',
      'محادثة',
      'ميساج',
      'واتساب',
      'تواصل',
      'رقم',
      'حظر',
      'whatsapp',
      'chat',
      'message',
      'contact',
      'hdra',
    ],
  },
  {
    id: 'safety_tips',
    topic: 'Sécurité remise & retour',
    titleFr: 'Bonnes pratiques de sécurité lors de la remise',
    answerFr:
      'Rencontrez-vous dans un lieu public ou éclairé, testez ensemble le matériel et ses accessoires avant le départ, générez le contrat PDF récapitulatif depuis la réservation et gardez tous vos échanges dans le chat KriL avant confirmation.',
    titleDarija: 'نصائح الأمان عند التسليم والإرجاع',
    answerDarija:
      'تلاقاو فبلاصة عمومية ومضوية، جربو الماتريال والملحقات بجوج قبل ما تمشيو، طبعو عقد الكراء PDF من الطلب ديالكم، وخليو كاع الهضرة فالشات ديال KriL قبل التأكيد.',
    answerDarijaLat:
      'Tla9aw f blasa 3oumoumiya, jerbo l-matériel w l-accessoires bjouj 9bel ma temchiw, telechargiw contrat PDF w khlliw hadra f chat d KriL.',
    answerEn:
      'Meet in a safe public spot, test all gear and accessories together at handoff, download the printable PDF rental contract from your booking, and keep coordination inside KriL chat before confirmation.',
    keywords: [
      'securite',
      'conseil',
      'contrat',
      'pdf',
      'remise',
      'controle',
      'arnaque',
      'أمان',
      'نصائح',
      'عقد',
      'معاينة',
      'سلامة',
      'securite',
      'aman',
      'contrat',
      'safety',
    ],
  },
  {
    id: 'privacy_and_ai_note',
    topic: 'Confidentialité & IA Gemini',
    titleFr: 'Confidentialité (Loi 09-08) et note sur l’IA Gemini (palier gratuit)',
    answerFr:
      'KriL respecte la loi marocaine 09-08 (CNDP) : vos numéros privés et pièces CIN ne sont jamais publics, et vous pouvez demander accès ou suppression via support@kril.ma. Note IA : Assistant KriL utilise l’API Gemini (palier gratuit possible) ; sur le palier gratuit de Google, vos requêtes peuvent servir à améliorer les modèles Google, donc n’y saisissez jamais de numéro de CIN, mot de passe ou donnée bancaire.',
    titleDarija: 'الخصوصية (القانون 09-08) وملاحظة الذكاء الاصطناعي Gemini',
    answerDarija:
      'KriL كيحترم القانون المغربي 09-08 (CNDP): رقمك ووثيقة لاكارط عمرهم ما كيتنشرو للعموم، وتقدر تطلب الاطلاع ولا المسح عبر support@kril.ma. ملاحظة حول الذكاء الاصطناعي: مساعد KriL كيخدم بـ Gemini (واللي يقدر يكون فالباقة المجانية)؛ فهاد الباقة، الأسئلة تقدر تستعملها Google لتحسين الخدمة، داكشي علاش ما عمرك تكتب فالشات رقم لاكارط (CIN)، كلمة السر ولا معلومات بنكية.',
    answerDarijaLat:
      'KriL kay7tarem qanoun 09-08 (CNDP): nmrtk w la CIN dima sirriya. Mola7ada: Assistant KriL kaykhdem b Gemini (free tier momkin yst3mel messages l ta7sin Google), donc ma tktebch fih CIN wla mot de passe wla carte bancaire.',
    answerEn:
      'KriL complies with Moroccan Law 09-08 (CNDP): phone numbers and CIN documents are never public, and data requests go to support@kril.ma. AI note: Assistant KriL uses Gemini (free tier may apply, where Google may use prompts to improve models), so never enter your CIN number, password, or bank details in the chat.',
    keywords: [
      'confidentialite',
      'donnees',
      'cndp',
      '09-08',
      'gemini',
      'ia',
      'gratuit',
      'vie privee',
      'خصوصية',
      'معطيات',
      'قانون',
      'الذكاء الاصطناعي',
      'مجاني',
      'سري',
      'privacy',
      'khousoussiya',
      'data',
      'free tier',
    ],
  },
  {
    id: 'contact_and_support',
    topic: 'Contact & Support',
    titleFr: 'Contacter le support KriL Maroc',
    answerFr:
      'Vous pouvez écrire depuis la page « Contact & Support » (?view=contact), envoyer un e-mail à support@kril.ma ou appeler le +212 5 39 00 42 10 (Lundi au Samedi, 09h00 – 19h00 GMT+1).',
    titleDarija: 'التواصل مع فريق الدعم KriL المغرب',
    answerDarija:
      'تقدر تصيفط لينا رسالة من صفحة « تواصل معانا »، ولا عبر الإيميل support@kril.ma، ولا تعيط لينا فـ +212 5 39 00 42 10 (من الاثنين للسبت، 09:00 – 19:00 بتوقيت المغرب).',
    answerDarijaLat:
      'Tqder tssefet lina men saf7a d Contact, b email support@kril.ma, wla t3iyyet l +212 5 39 00 42 10 (Tnain tal Sebt, 09:00 - 19:00).',
    answerEn:
      'Reach KriL Support via the Contact page (?view=contact), by email at support@kril.ma, or by phone at +212 5 39 00 42 10 (Mon–Sat, 09:00–19:00 GMT+1).',
    keywords: [
      'contact',
      'support',
      'aide',
      'joindre',
      'email',
      'telephone',
      'تواصل',
      'دعم',
      'مساعدة',
      'اتصال',
      'تليفون',
      'contact',
      'support',
      'moussa3ada',
      'help',
    ],
  },
  {
    id: 'cities',
    topic: 'Villes au Maroc',
    titleFr: 'Villes disponibles et ajout de ville',
    answerFr:
      'Plus de 43 villes marocaines sont déjà actives (Casablanca, Rabat, Tanger, Tétouan, Marrakech, Fès, Agadir, Oujda, Chefchaouen, Essaouira…). Si votre ville manque, utilisez « + Ajouter une ville » lors de l’inscription ou de la mise en ligne.',
    titleDarija: 'المدن المغربية وإضافة مدينة جديدة',
    answerDarija:
      'كاينة أكثر من 43 مدينة مغربية نشطة (الدار البيضاء، الرباط، طنجة، تطوان، مراكش، فاس، أكادير، وجدة، شفشاون، الصويرة...). إلا ما لقيتيش مدينتك، ضغط على « + زيد مدينة جديدة » وقت التسجيل ولا نشر الماتريال.',
    answerDarijaLat:
      'Kayna ktar men 43 mdina mghribiya (Casa, Rabat, Tanger, Marrakech, Fes, Agadir...). Ila makantch mdintk, cliki 3la "+ Ajouter une ville".',
    answerEn:
      'Over 43 Moroccan cities are active (Casablanca, Rabat, Tangier, Marrakech, Fes, Agadir, and more). If yours is missing, click "+ Add a city" when signing up or listing gear.',
    keywords: [
      'ville',
      'villes',
      'maroc',
      'ajouter ville',
      'geolocalisation',
      'المدن',
      'مدينة',
      'مدينتي',
      'المغرب',
      'mdina',
      'moudoun',
      'city',
      'cities',
    ],
  },
];

export function searchKnowledgeBase(
  rawQuery: string,
  maxResults = 3
): KnowledgeBaseEntry[] {
  const norm = normalizeSearchText(rawQuery);
  if (!norm) return [];
  const tokens = norm.split(' ').filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const scored = KRIL_KNOWLEDGE_BASE.map((entry) => {
    const haystack = normalizeSearchText(
      [
        entry.topic,
        entry.titleFr,
        entry.answerFr,
        entry.titleDarija,
        entry.answerDarija,
        entry.answerDarijaLat,
        ...entry.keywords,
      ].join(' ')
    );

    let score = 0;
    for (const kw of entry.keywords) {
      const nkw = normalizeSearchText(kw);
      if (!nkw) continue;
      if (norm.includes(nkw)) {
        score += nkw.includes(' ') ? 6 : 4;
      }
    }
    for (const tok of tokens) {
      if (haystack.includes(tok)) {
        score += 1;
      }
    }

    return { entry, score };
  })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, maxResults).map((r) => r.entry);
}

export function formatKnowledgeBaseForPrompt(): string {
  return KRIL_KNOWLEDGE_BASE.map(
    (entry, index) =>
      `[${index + 1}] ${entry.id.toUpperCase()} (${entry.topic})\n- FR: ${entry.answerFr}\n- DARIJA: ${entry.answerDarija}`
  ).join('\n');
}
