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
    status: 'قيد المراجعة',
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
  }
];
