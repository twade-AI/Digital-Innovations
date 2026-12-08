/* One curriculum source: all Passport lessons are selected from Removes.
   Shared IDs reuse teaching content and evidence; completion has its own key. */
var PASSPORT_IDS = [101,102,104,135,136,106,107,108,109,110,114,115,119,122,127,125,137,138,139,140];
var PASSPORT_TRACK = PASSPORT_IDS.map(function(id,index){
  var lesson=GCSE_UNITS.flatMap(function(u){return u.lessons;}).find(function(l){return l.id===id;});
  if(!lesson)throw new Error('Passport lesson missing from Removes: '+id);
  var section=['Understand and choose','Learn with AI','Create and verify','Test and improve'][Math.floor(index/5)];
  return Object.assign({},lesson,{section:section});
});
