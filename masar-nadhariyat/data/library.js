/* مسار النظريات: فهرس الكتب. كل كتاب مجموعة نظريات من مذكرة مقرر واحد، وبياناته في books/<id>/data/book.js وتُحمَّل عند فتحه.
   theories: فهرس خفيف لربط النظرية الواحدة بين الكتب عبر المفتاح key (لا يُعرض نص مصدر في كتاب آخر). */
window.MT = window.MT || { books: {} };
MT.library = [
  {
    id: 'nomow',
    title: 'نظريات النمو الإنساني',
    source: 'سيكولوجية النمو الإنساني، الفصل السابع',
    pages: 'ص ٢٢٨–٢٥٩',
    shelf: 'نظريات النمو',
    status: 'مدقق',
    theories: [
      { id: 'psychoanalysis', key: 'psychoanalysis', title: 'نظرية التحليل النفسي' },
      { id: 'behaviorism', key: 'behaviorism', title: 'النظرية السلوكية' },
      { id: 'sociocultural', key: 'sociocultural', title: 'نظرية التطور الاجتماعي والثقافي' },
      { id: 'psychosocial', key: 'psychosocial', title: 'نظرية النمو النفسي الاجتماعي' },
      { id: 'cognitive', key: 'cognitive', title: 'نظرية النمو المعرفي' },
      { id: 'attachment', key: 'attachment', title: 'نظرية التعلق' },
      { id: 'info-processing', key: 'info-processing', title: 'نموذج معالجة المعلومات' },
      { id: 'humanistic', key: 'humanistic', title: 'النظريات الإنسانية' },
      { id: 'moral', key: 'moral', title: 'نظرية النمو الأخلاقي' },
      { id: 'social-learning', key: 'social-learning', title: 'نظرية التعلم الاجتماعي' },
      { id: 'ecological', key: 'ecological', title: 'نظرية النظم البيئية' }
    ]
  },
  {
    id: 'dhakaa',
    title: 'نظريات الذكاء',
    source: 'علم النفس العام للدكتور معاوية أبو غزال، الفصل الخامس',
    pages: 'ص ١٥٥–١٧٤ و١٨٣–١٩٣',
    shelf: 'نظريات الذكاء',
    status: 'مدقق',
    theories: [
      { id: 'spearman', key: 'spearman', title: 'نظرية سبيرمان' },
      { id: 'thorndike', key: 'thorndike', title: 'نظرية ثورندايك' },
      { id: 'thurstone', key: 'thurstone', title: 'نظرية ثورستون' },
      { id: 'guilford', key: 'guilford', title: 'نظرية جيلفورد (بنية العقل)' },
      { id: 'cattell', key: 'cattell', title: 'نظرية كاتل' },
      { id: 'sternberg', key: 'sternberg', title: 'نظرية الذكاء الثلاثي (ستيرنبرغ)' },
      { id: 'gardner', key: 'gardner', title: 'نظرية الذكاءات المتعددة (غاردنر)' },
      { id: 'info-processing', key: 'info-processing', title: 'منحى معالجة المعلومات والذكاء' },
      { id: 'mayer-salovey', key: 'mayer-salovey', title: 'نظرية ماير وسالوفي' },
      { id: 'goleman', key: 'goleman', title: 'نموذج جولمان' }
    ]
  }
];
