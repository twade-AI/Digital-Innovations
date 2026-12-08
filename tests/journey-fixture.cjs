// Seed successful practice for tests of downstream rendering/export routes.
// Actual pupil interaction and every bypass gate are tested separately in
// removes-journey-browser.cjs; fixtures never add a production bypass.
module.exports=async function seedJourney(page,id,draft='My response uses the supplied evidence and explains the decision I made.'){
 await page.evaluate(({id,draft})=>{const d=DI_REMOVES_PRACTICE[id];for(let i=0;i<2;i++)DI_JOURNEY.answer(id,i,d.questions[i].correct??d.questions[i].answer);DI_JOURNEY.draft(id,draft);DI_JOURNEY.answer(id,2,d.questions[2].correct??d.questions[2].answer);if(!DI_JOURNEY.keep(id))throw Error('Could not seed learning record');}, {id,draft});
};
