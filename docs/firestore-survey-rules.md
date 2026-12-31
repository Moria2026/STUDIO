# כללי אבטחה לשאלון "זהות בעיני התושבים"

הכללים מוגדרים במסוף Firebase (פרויקט `metro-ramle`, ‏Firestore Database ← Rules), לא בקוד.

מוסיפים את הבלוק הבא בתוך `match /databases/{database}/documents { ... }`, ליד הבלוק הקיים, בלי לשנות אותו.
במקום `TEAM_CONDITION` מדביקים את אותו תנאי שמופיע אחרי `allow write: if` בבלוק של `shared` (רשימת כתובות הצוות), ואז לוחצים Publish.

```
match /surveyResponses/{id} {
  allow create: if id.matches('^[0-9a-f]{64}$')
    && request.resource.data.keys().hasAll(['v','createdAt','age','years','ties','home','cues','change','comment','places'])
    && request.resource.data.keys().hasOnly(['v','createdAt','age','years','ties','home','cues','change','comment','places'])
    && request.resource.data.v == 1
    && request.resource.data.createdAt is timestamp
    && request.resource.data.age is string && request.resource.data.age.size() <= 30
    && request.resource.data.years is string && request.resource.data.years.size() <= 30
    && request.resource.data.ties is list && request.resource.data.ties.size() <= 5
    && request.resource.data.home is string && request.resource.data.home.size() <= 40
    && request.resource.data.cues is list && request.resource.data.cues.size() <= 5
    && request.resource.data.change is string && request.resource.data.change.size() <= 40
    && request.resource.data.comment is string && request.resource.data.comment.size() <= 400
    && request.resource.data.places is list && request.resource.data.places.size() <= 3;
  allow read: if TEAM_CONDITION;
  allow update, delete: if false;
}
```

אם יש בכללים בלוק כללי כמו `match /{document=**}` שמתיר קריאה לכולם, הוא יחשוף גם את השאלונים. במקרה כזה צריך לצמצם אותו.

משנים שאלה או שדה בשאלון? מעדכנים גם כאן ובמסוף.

מחיקת שאלוני בדיקה: Firestore Database ← Data ← `surveyResponses`.
