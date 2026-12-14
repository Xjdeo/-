/* نوع المحتوى في الخلاصة (لون الشارة والشريط): لكل وحدة t بترتيب المحاور، و c بمعرّفات الجداول.
   قيمة المحور: نوع واحد للمحور المتجانس، أو كائن {عنوان عقدة المستوى الأول: نوعها} للمحور المختلط، أو null بلا لون.
   الأنواع: def تعريف، div تقسيم، seq مراحل وخطوات، rule مبادئ وشروط، aim أهمية وأهداف، cmp مقارنة.
   وصف شكلي من صنع الموقع لا يضيف إلى نص المذكرة. */
window.MASAR = window.MASAR || {};
MASAR.kinds = {
 "u1": {
  "t": [
   null,
   "def",
   "aim"
  ],
  "c": {
   "diffTypes": "div",
   "measureGoals": "aim"
  }
 },
 "u2": {
  "t": [
   null,
   null,
   "seq"
  ],
  "c": {}
 },
 "u3": {
  "t": [
   "div",
   null
  ],
  "c": {
   "scaleTypes": "div"
  }
 },
 "u4": {
  "t": [
   null,
   {
    "خطوات تصميم الاستبانة": "seq"
   },
   "rule",
   "div"
  ],
  "c": {
   "checkVsRating": "cmp",
   "openVsClosed": "cmp"
  }
 },
 "u5": {
  "t": [
   {
    "تعريف المقابلة": "def",
    "الفرق بينها وبين الاستبيان": "cmp",
    "مجالاتها": "div",
    "خطوات المقابلة": "seq"
   },
   {
    "أشكالها": "div"
   },
   {
    "تعريف الملاحظة": "def"
   },
   null
  ],
  "c": {
   "interviewVsQuest": "cmp",
   "interviewProsCons": "cmp"
  }
 },
 "u6": {
  "t": [
   {
    "تعريف التقويم التربوي": "def",
    "تعريف آخر": "def"
   },
   "cmp",
   null,
   null
  ],
  "c": {
   "measureVsEval": "cmp"
  }
 }
};
