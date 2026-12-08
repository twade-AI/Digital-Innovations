/* AEP course slots retain their IDs for existing progress. Shared teaching has one source. */
var AEP_SHARED_LESSONS = {
  "1": 101,

  "4": 138,
  "5": 125,
  "6": 127,
  "7": 129,
  "9": 107,
  "10": 115,
  "11": 126,

  "13": 119,
  "15": 137,
  "16": 128,
  "44": 133,

  "46": 122,
  "48": 106,
  "51": 102,
  "58": 131
};
var AEP_SLOT_REDIRECTS={2:1,12:9,45:46};
(function(){
  UNITS.forEach(function(u){u.lessons=u.lessons.filter(function(l){return !AEP_SLOT_REDIRECTS[l.id];});u.lessons.forEach(function(l){if(l.prereqs)l.prereqs=Array.from(new Set(l.prereqs.map(function(id){return AEP_SLOT_REDIRECTS[id]||id;}))).filter(function(id){return id!==l.id;});});});
  var canonical=GCSE_UNITS.flatMap(function(u){return u.lessons;});
  UNITS.forEach(function(u){u.lessons.forEach(function(l){
    var id=AEP_SHARED_LESSONS[l.id];if(!id)return;
    var source=canonical.find(function(s){return s.id===id;});
    l.previousTitle=l.title;l.title=source.title;l.desc=source.desc;l.time=source.time;
    l.sharedLessonId=id;l.objectives=['Complete the shared lesson and its independent evidence task.'];
  });});
})();
function aepLessonURL(id,evidence){
  id=AEP_SLOT_REDIRECTS[id]||id;
  var source=AEP_SHARED_LESSONS[id];
  return (source?'removes.html?lesson='+source+'&aep='+id:'index.html?lesson='+id)+(evidence?'&evidence=1':'');
}
