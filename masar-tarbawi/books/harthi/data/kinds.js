/* نوع المحتوى في الخلاصة (لون الشارة والشريط): لكل وحدة t بترتيب المحاور، و c بمعرّفات الجداول.
   قيمة المحور: نوع واحد للمحور المتجانس، أو كائن {عنوان عقدة المستوى الأول: نوعها} للمحور المختلط، أو null بلا لون.
   الأنواع: def تعريف، div تقسيم، seq مراحل وخطوات، rule مبادئ وشروط، aim أهمية وأهداف، cmp مقارنة.
   وصف شكلي من صنع الموقع لا يضيف إلى نص المذكرة. */
window.MASAR = window.MASAR || {};
MASAR.kinds = {
 "u1": {
  "t": [
   {
    "أهداف علم النفس": "aim"
   },
   "div",
   null,
   "div",
   {
    "أهدافه للمعلم": "aim"
   },
   "div"
  ],
  "c": {
   "goals": "aim",
   "schools": "div",
   "confusable-fields": "cmp",
   "methods": "div",
   "observation": "div"
  }
 },
 "u2": {
  "t": [
   "seq",
   "seq",
   "seq",
   "seq"
  ],
  "c": {
   "organic": "seq",
   "bases": "cmp"
  }
 },
 "u3": {
  "t": [
   "def",
   null,
   null
  ],
  "c": {
   "age-limits": "cmp"
  }
 },
 "u4": {
  "t": [
   "def",
   "cmp",
   "rule",
   null,
   null,
   null
  ],
  "c": {
   "theories": "cmp",
   "learn-teach": "cmp",
   "conditions": "rule"
  }
 },
 "u5": {
  "t": [
   null,
   null,
   "div",
   "div",
   null
  ],
  "c": {
   "primary-secondary": "cmp",
   "needs": "div"
  }
 },
 "u6": {
  "t": [
   "div",
   {
    "مراحل التذكر": "seq",
    "أنواع التذكر": "div"
   },
   {
    "أنواع الانتباه": "div"
   },
   {
    "من شروط الإدراك": "rule"
   },
   "div"
  ],
  "c": {
   "intelligence": "cmp",
   "attention": "div",
   "thinking": "div"
  }
 },
 "u7": {
  "t": [
   {
    "مراحل التقويم التربوي": "seq",
    "أساليب التقويم التي يستخدمها المعلم لقياس مستوى الطلاب": "div"
   },
   {
    "الخطوات": "seq",
    "الأهداف": "aim",
    "أسس التقويم": "rule"
   },
   "div"
  ],
  "c": {
   "stages": "seq",
   "tests": "cmp",
   "qualities": "rule"
  }
 }
};
