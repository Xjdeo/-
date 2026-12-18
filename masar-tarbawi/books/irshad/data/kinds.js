/* نوع المحتوى في الخلاصة (لون الشارة والشريط): لكل وحدة t بترتيب المحاور، و c بمعرّفات الجداول.
   قيمة المحور: نوع واحد للمحور المتجانس، أو كائن {عنوان عقدة المستوى الأول: نوعها} للمحور المختلط، أو null بلا لون.
   الأنواع: def تعريف، div تقسيم، seq مراحل وخطوات، rule مبادئ وشروط، aim أهمية وأهداف، cmp مقارنة.
   وصف شكلي من صنع الموقع لا يضيف إلى نص الفصل. */
window.MASAR = window.MASAR || {};
MASAR.kinds = {
 "u1": {
  "t": [
   {
    "من البحث العلمي إلى النظرية": "seq"
   },
   {
    "تعريف النظرية النفسية": "def",
    "هدف النظرية": "aim",
    "فائدة دراسة نظريات الإرشاد": "aim"
   },
   {
    "فائدة تعدد النظريات": "aim"
   }
  ],
  "c": {
   "extremes": "cmp"
  }
 },
 "u2": {
  "t": [
   {
    "المكونات الرئيسية للنظرية": "div"
   },
   {
    "تعريف الذات": "def"
   },
   {
    "تعريف مفهوم الذات": "def",
    "مكوناته": "div",
    "وظيفة مفهوم الذات": "aim"
   },
   null,
   {
    "مستويات الذات عند فيرنون": "div"
   },
   null,
   null,
   null
  ],
  "c": {
   "rogersHistory": "seq",
   "selfConceptTypes": "div",
   "experiences": "cmp",
   "phenomenalField": "cmp",
   "vernonLevels": "div",
   "publicPrivate": "cmp"
  }
 },
 "u3": {
  "t": [
   null,
   {
    "وظيفة الدافع في عملية التعلم": "aim"
   },
   null,
   {
    "سلسلة عمليات التعلم": "seq"
   },
   null,
   {
    "خطوات عملية الإرشاد": "seq"
   },
   null
  ],
  "c": {
   "drivesRewards": "cmp",
   "learningCycle": "seq"
  }
 },
 "u4": {
  "t": [
   {
    "تعريف المجال": "def"
   },
   null,
   null,
   null,
   null,
   null,
   null,
   null,
   null,
   null
  ],
  "c": {
   "fieldTypes": "cmp",
   "boundaries": "cmp",
   "dynamicsConcepts": "def",
   "valence": "cmp",
   "regression": "cmp"
  }
 },
 "u5": {
  "t": [
   null,
   null,
   "div",
   {
    "هدف التحليل العاملي": "aim"
   },
   null,
   null,
   null
  ],
  "c": {
   "traitTypes": "div",
   "eysenckCattell": "cmp"
  }
 },
 "u6": {
  "t": [
   null,
   "div",
   {
    "أهمية الذات (self)": "aim",
    "الأنماط النفسية": "div"
   },
   "div",
   {
    "مراحل تطور الغريزة الجنسية": "seq"
   },
   null,
   null,
   null,
   {
    "خطوات التحليل النفسي في عملية الإرشاد": "seq"
   },
   null
  ],
  "c": {
   "personalityStructure": "div",
   "consciousnessLevels": "div"
  }
 },
 "u7": {
  "t": [
   {
    "فائدة معرفة أوجه الشبه والاختلاف": "aim"
   },
   "cmp",
   "cmp",
   {
    "فائدة التشابه والتقارب": "aim"
   }
  ],
  "c": {
   "differences": "cmp",
   "directNondirect": "cmp",
   "fiveTheories": "cmp"
  }
 }
};
