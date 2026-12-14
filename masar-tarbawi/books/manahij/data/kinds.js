/* نوع المحتوى في الخلاصة (لون الشارة والشريط): لكل وحدة t بترتيب المحاور، و c بمعرّفات الجداول.
   قيمة المحور: نوع واحد للمحور المتجانس، أو كائن {عنوان عقدة المستوى الأول: نوعها} للمحور المختلط، أو null بلا لون.
   الأنواع: def تعريف، div تقسيم، seq مراحل وخطوات، rule مبادئ وشروط، aim أهمية وأهداف، cmp مقارنة.
   وصف شكلي من صنع الموقع لا يضيف إلى نص المذكرة. */
window.MASAR = window.MASAR || {};
MASAR.kinds = {
 "u1": {
  "t": [
   "def",
   "def",
   "cmp",
   "def",
   "cmp",
   null,
   "rule",
   null,
   null
  ],
  "c": {
   "tradVsModern": "cmp",
   "termsChain": "def",
   "islamVsPhilosophies": "cmp",
   "abstractionLevels": "div"
  }
 },
 "u2": {
  "t": [
   "div",
   {
    "الهدف لغةً": "def",
    "الهدف اصطلاحًا": "def",
    "مستويات الأهداف": "div"
   },
   {
    "شروط صياغة الهدف": "rule"
   },
   "div",
   "aim",
   {
    "تعريفه": "def",
    "خطوات اختيار المحتوى": "seq"
   }
  ],
  "c": {
   "goalLevels": "div",
   "cognitiveLevels": "div",
   "goalImportance": "aim",
   "contentSteps": "seq"
  }
 },
 "u3": {
  "t": [
   {
    "في التربية القديمة": "def",
    "في التربية الحديثة": "def",
    "المعايير ١–٤": "rule",
    "المعايير ٥–٨": "rule",
    "المعايير ٩–١١": "rule"
   },
   "div",
   "div",
   {
    "مفهومها": "def",
    "شروطها": "rule"
   },
   {
    "مفهومها": "def"
   },
   {
    "مفهومها": "def",
    "خطواتها ١–٣": "seq",
    "خطواتها ٤–٦": "seq"
   },
   {
    "مفهومها": "def",
    "مبادئ نجاحها": "rule",
    "خطواتها": "seq"
   },
   {
    "مفهومها": "def",
    "شروطها": "rule"
   },
   {
    "مفهومها": "def",
    "خطواتها ١–٣": "seq",
    "خطواتها ٤–٦": "seq"
   },
   {
    "مفهومها": "def"
   }
  ],
  "c": {
   "oldVsNewMethods": "cmp",
   "methodClassification": "div",
   "latestClassification": "div",
   "sevenMethods": "def",
   "stepsCompare": "seq"
  }
 },
 "u4": {
  "t": [
   {
    "مفهومها": "def",
    "أهميتها ١–٤": "aim",
    "أهميتها ٥–٨": "aim",
    "أهميتها ٩–١١": "aim",
    "معايير اختيارها ١–٢": "rule",
    "معايير اختيارها ٣–٤": "rule"
   },
   {
    "مفهومها": "def",
    "الفرق بينها وبين تقنيات التعليم": "cmp",
    "أهميتها ١–٤": "aim",
    "أهميتها ٥–٨": "aim",
    "أهميتها ٩–١٠": "aim"
   },
   "div",
   "rule"
  ],
  "c": {
   "mediaClassification": "div",
   "activitiesVsMedia": "cmp"
  }
 },
 "u5": {
  "t": [
   {
    "التقويم لغةً": "def",
    "التقويم اصطلاحًا": "def",
    "أهميته ١–٣": "aim",
    "أهميته ٤–٦": "aim",
    "أسسه ١–٤": "rule",
    "أسسه ٥–٨": "rule"
   },
   null,
   null,
   {
    "تعريف الاختبارات الموضوعية": "def"
   },
   "div",
   null,
   null,
   null,
   null
  ],
  "c": {
   "evalImportance": "aim",
   "objectiveTests": "div",
   "essayVsObjective": "cmp",
   "writtenTests": "div"
  }
 }
};
