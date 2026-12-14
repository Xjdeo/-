/* نوع المحتوى في الخلاصة (لون الشارة والشريط): لكل وحدة t بترتيب المحاور، و c بمعرّفات الجداول.
   قيمة المحور: نوع واحد للمحور المتجانس، أو كائن {عنوان عقدة المستوى الأول: نوعها} للمحور المختلط، أو null بلا لون.
   الأنواع: def تعريف، div تقسيم، seq مراحل وخطوات، rule مبادئ وشروط، aim أهمية وأهداف، cmp مقارنة.
   وصف شكلي من صنع الموقع لا يضيف إلى نص المذكرة. */
window.MASAR = window.MASAR || {};
MASAR.kinds = {
 "u1": {
  "t": [
   "def",
   "aim",
   "aim",
   "aim"
  ],
  "c": {
   "usulDefs": "def"
  }
 },
 "u2": {
  "t": [
   "def",
   "aim",
   "rule",
   "div",
   "div",
   "div"
  ],
  "c": {
   "aslLangTerm": "def",
   "proposedUsul": "div",
   "islamicUsul": "div"
  }
 },
 "u3": {
  "t": [
   {
    "تعريف الأسرة": "def"
   },
   null,
   null,
   null
  ],
  "c": {
   "wasait": "div"
  }
 },
 "u4": {
  "t": [
   "def",
   "div",
   "aim"
  ],
  "c": {
   "theories": "div",
   "eduFunctions": "aim"
  }
 },
 "u5": {
  "t": [
   "def",
   "div",
   "rule",
   "aim",
   null
  ],
  "c": {
   "goalLangTerm": "def",
   "goalLevels": "div"
  }
 },
 "u6": {
  "t": [
   {
    "مفهوم الأصول الثقافية": "def"
   },
   null,
   {
    "تعريف التربية الاجتماعية الإسلامية": "def",
    "أهدافها": "aim"
   },
   {
    "مجالات الأصول الاقتصادية": "div",
    "تعريف أصول التربية الاقتصادية الإسلامية": "def",
    "أهمية دراستها": "aim",
    "الدعائم الأساسية للتربية الاقتصادية الإسلامية": "rule"
   }
  ],
  "c": {
   "akhlaqSociety": "cmp",
   "econPillars": "rule"
  }
 },
 "u7": {
  "t": [
   "cmp",
   null
  ],
  "c": {
   "teacherOldNew": "cmp"
  }
 },
 "u8": {
  "t": [
   null,
   null
  ],
  "c": {}
 }
};
