/* نوع المحتوى في الخلاصة (لون الشارة والشريط): لكل وحدة t بترتيب المحاور، و c بمعرّفات الجداول.
   قيمة المحور: نوع واحد للمحور المتجانس، أو كائن {عنوان عقدة المستوى الأول: نوعها} للمحور المختلط، أو null بلا لون.
   الأنواع: def تعريف، div تقسيم، seq مراحل وخطوات، rule مبادئ وشروط، aim أهمية وأهداف، cmp مقارنة.
   وصف شكلي من صنع الموقع لا يضيف إلى نص المذكرة. */
window.MASAR = window.MASAR || {};
MASAR.kinds = {
 "u1": {
  "t": [
   "def",
   {
    "تقنيات التعليم": "def",
    "الوسائل التعليمية": "def"
   },
   "aim",
   null,
   "aim",
   "div",
   null
  ],
  "c": {
   "defs": "def",
   "techVsMedia": "cmp",
   "studentTeacher": "aim",
   "goalsFunctions": "aim",
   "components": "div"
  }
 },
 "u2": {
  "t": [
   "def",
   "aim",
   "aim",
   "def",
   null,
   null,
   null,
   {
    "الفرق الأساسي": "cmp"
   }
  ],
  "c": {
   "teacherVsDesigner": "cmp"
  }
 },
 "u3": {
  "t": [
   "def",
   "aim",
   "aim",
   "div",
   null
  ],
  "c": {
   "objVsImp": "aim",
   "centerComponents": "div"
  }
 },
 "u4": {
  "t": [
   "def",
   "rule",
   "seq",
   null,
   "div"
  ],
  "c": {
   "procedures": "seq",
   "systems": "div"
  }
 },
 "u5": {
  "t": [
   {
    "التعريف": "def",
    "الغاية": "aim"
   },
   "div",
   {
    "تعريفه": "def"
   },
   {
    "تعريفه": "def"
   },
   {
    "تعريفه": "def"
   },
   null,
   null,
   "rule"
  ],
  "c": {
   "elearningModes": "div",
   "theories": "div",
   "requirements": "rule"
  }
 }
};
