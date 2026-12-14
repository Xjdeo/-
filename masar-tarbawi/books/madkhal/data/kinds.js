/* نوع المحتوى في الخلاصة (لون الشارة والشريط): لكل وحدة t بترتيب المحاور، و c بمعرّفات الجداول.
   قيمة المحور: نوع واحد للمحور المتجانس، أو كائن {عنوان عقدة المستوى الأول: نوعها} للمحور المختلط، أو null بلا لون.
   الأنواع: def تعريف، div تقسيم، seq مراحل وخطوات، rule مبادئ وشروط، aim أهمية وأهداف، cmp مقارنة.
   وصف شكلي من صنع الموقع لا يضيف إلى نص المذكرة. */
window.MASAR = window.MASAR || {};
MASAR.kinds = {
 "u1": {
  "t": [
   null,
   "aim",
   "def"
  ],
  "c": {
   "defViews": "cmp"
  }
 },
 "u2": {
  "t": [
   "div",
   null
  ],
  "c": {
   "systemComponents": "div"
  }
 },
 "u3": {
  "t": [
   null,
   null,
   null,
   {
    "وظيفتها": "aim"
   },
   {
    "ما يتطلبه التعلم الفعال": "rule"
   },
   null,
   {
    "أهميته": "aim"
   }
  ],
  "c": {}
 },
 "u4": {
  "t": [
   "aim",
   {
    "معناه": "def"
   },
   {
    "معناه": "def"
   },
   {
    "معناه": "def",
    "شرطه": "rule"
   },
   "aim"
  ],
  "c": {
   "threeGoals": "aim",
   "theoreticalApplied": "cmp"
  }
 },
 "u5": {
  "t": [
   "aim",
   null
  ],
  "c": {
   "ausubelViews": "cmp"
  }
 },
 "u6": {
  "t": [
   {
    "تصنيفات البحوث التربوية": "div",
    "التصنيف بحسب الزمن": "div"
   },
   "div",
   {
    "غايتها": "aim"
   },
   {
    "شكلاها": "div",
    "أيهما أدق": "cmp"
   },
   null,
   {
    "معنى التجريب": "def",
    "شروط قابلية الظاهرة للدراسة التجريبية": "rule"
   },
   null
  ],
  "c": {
   "timeMethods": "div",
   "longVsCross": "cmp",
   "groups": "cmp",
   "studyTypes": "div",
   "variables": "div"
  }
 }
};
