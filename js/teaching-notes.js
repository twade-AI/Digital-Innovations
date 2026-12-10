/* Authored teaching explanations: direct guidance, worked examples and clear next steps. */
var DI_TEACHING_NOTES = {
  "3": {
    "goal": "Explain why developing a rule and testing that rule need different examples.",
    "explanation": "Think about how you would teach someone to recognise a spam message. You would show them examples, explain the labels and then see how they handle new messages. Supervised learning follows a similar sequence: training examples pair an input with the answer the model should learn to produce. Validation examples help developers compare versions and choose settings. Test examples are kept separate for the final check. That separation matters. Once you have used a test answer to improve the model, choose a fresh example to find out whether the improvement carries across.",
    "example": "Suppose you write a rule for sorting twelve fictional messages. If you keep changing it until all twelve are correct, testing it on the same twelve tells you little about a thirteenth message. Reserve examples before developing the rule."
  },
  "8": {
    "goal": "Design human oversight that can actually prevent or correct a consequential mistake.",
    "explanation": "Putting a person in charge means giving them a real opportunity to influence the outcome. They need to see the relevant evidence, have time to consider it and be able to stop or change the action. You will sometimes see the terms human-in-the-loop, for approval before an action, and human-on-the-loop, for monitoring with a chance to intervene. Look closely at what the person can actually do in either arrangement. In this lesson, choose where a human decision would be most useful and explain what information that person needs.",
    "example": "A reviewer sees a proposed email, its recipient and the source for a key claim before sending. That is more useful than an “Approve” button beside a vague label saying “Process complete”."
  },
  "14": {
    "goal": "Distinguish matching a face from establishing identity or guilt.",
    "explanation": "Face recognition covers two different tasks. Verification asks whether an image matches a claimed identity, such as the person enrolled on a phone. Identification searches a collection for a possible match. Both use a similarity score, with a threshold that determines which comparisons count as matches. Lowering the threshold can admit more false matches; raising it can miss genuine ones. The sensible choice depends on what happens next. As you work through the case, consider the consequences for the person being identified and the further checks needed before anyone acts.",
    "example": "Unlocking a device and searching a large suspect database ask different questions. A candidate match in the second setting is a lead to investigate, not proof of identity or wrongdoing."
  },
  "17": {
    "goal": "Test whether a policy gives someone enough information to make a real decision.",
    "explanation": "Imagine opening a school policy because you need to decide whether you can use AI to improve a draft. You should be able to find an answer, understand what you must acknowledge and know whom to ask if the task is unclear. That is the job of a useful policy. Read the wording in this lesson as someone trying to make a decision. Find the point where it helps, the point where it leaves you guessing and a change that would make the rule easier to follow. Use a concrete example to explain your choice.",
    "example": "“AI may support learning” leaves open whether a pupil may submit a generated answer. A worked example about planning, feedback and final submission can make the boundary easier to apply."
  },
  "18": {
    "goal": "Apply the actual task rules when deciding what AI help is permitted.",
    "explanation": "Start with the instructions for the work in front of you. They tell you which help is allowed and which thinking you need to do yourself. A chatbot can be useful for a practice discussion while being prohibited in an assessment. Traffic-light labels help organise these decisions, but each school and assignment defines what the colours mean. Read that definition before choosing a tool. If the instructions leave a gap, ask your teacher before using AI. Acknowledgement explains the help you used; it does not give permission to use help the task prohibits.",
    "example": "A pupil is allowed to ask for hints during practice but must complete the final explanation unaided. Copying a generated explanation with an acknowledgement would still miss the stated requirement."
  },
  "19": {
    "goal": "Draft a short policy that a reader can use and challenge fairly.",
    "explanation": "A good policy helps people act with confidence. It explains why the rule exists, who it applies to and what to do in familiar situations. Start your draft with the decisions a pupil or teacher will actually face. Then write a short rule, an example and a route for questions. Test it with three cases: something clearly allowed, something clearly prohibited and something that needs discussion. Where two readers reach different answers, improve the wording. You are developing a classroom proposal here; the school's current rules continue to apply.",
    "example": "A draft says “declare all assistance” but never explains where. Adding a clear place and example for acknowledgement makes compliance possible; simply repeating the requirement in bold does not."
  },
  "20": {
    "goal": "Evaluate a policy proposal through a fair, evidence-based decision process.",
    "explanation": "Ratification is the process of formally adopting a proposal. Before that happens, people need a fair opportunity to question its wording and consider its effects. In this lesson, you will rehearse that process by taking three roles: the proposer, a person affected by the rule and a reviewer looking for weaknesses. Let each role ask a serious question. Decide whether to accept, revise or reject the proposal, and record why. Describe this as your own simulated review so a later reader understands whose views were considered and who still needs to be consulted.",
    "example": "An objection identifies that pupils using accessibility support could be caught by a blanket ban. A useful response examines the actual wording and proposes a justified clarification before the decision is made."
  },
  "21": {
    "goal": "Define a capstone that demonstrates a useful idea and makes its limits visible.",
    "explanation": "Your capstone is a chance to bring your learning together in something useful. Begin with a clear need, build a small response and test the part that matters most. A prototype helps you learn about a design before investing in a finished product. It can be a paper sketch, a clickable mock-up or a working application. Choose the form that answers your question. Keep the decisions, mistakes and improvements in your project record. At the end, show what your tests revealed and explain the next step you would take.",
    "example": "A paper booking interface can reveal that people cannot find the date field. It cannot demonstrate that a future booking database will remain secure under real use."
  },
  "22": {
    "goal": "Turn a broad interest into a problem you can investigate and test.",
    "explanation": "Start with a difficulty someone faces. Who is trying to do what, and where do they get stuck? Answering those questions gives your project a purpose. It also leaves you free to compare different solutions before committing to one. Find evidence of the difficulty and decide what improvement would look like. For the independent route, use the fictional case and label it clearly. Then write a problem statement specific enough to investigate within the time available. A useful project begins with a question you can answer.",
    "example": "“Build an AI homework app” names a solution. “A fictional pupil cannot tell which task is due first from an unstructured list” names a difficulty that several different solutions could address."
  },
  "23": {
    "goal": "Translate an ethical concern into a design requirement and a test.",
    "explanation": "Ethical design starts with the choices you make while building. Privacy, fairness and access become practical when they affect what the system collects, who can use it and how mistakes are put right. Choose one concern and follow it through: who is affected, what needs to change and how will you check the change? Write these together so your principle leads to an action. Review the design again after testing. You will often spot a consequence more clearly once you have seen someone try to complete the task.",
    "example": "If a prototype only needs a practice question, requiring the pupil’s home address adds unnecessary information. A test can check that the task still works when that field is removed."
  },
  "24": {
    "goal": "Draw how information moves through your project and identify the important boundaries.",
    "explanation": "Draw the journey information takes through your system. Start with what the user enters, then show where it is processed, stored and sent, and what comes back. Label each arrow with the information it carries. This is your architecture: a picture of how the parts fit together. Pay particular attention to places where information passes to another service or person. These are trust boundaries, where access and control change. Your diagram should help a reviewer understand both the normal route and what happens when a step fails.",
    "example": "An arrow from a pupil’s document to an external service is a disclosure of that document. Labelling it “AI” hides the important question of exactly what leaves the device."
  },
  "25": {
    "goal": "Treat a prompt as a specification whose requirements can be tested.",
    "explanation": "Treat your prompt as a brief that another person could check. Explain the task, provide the relevant facts, state the requirements and describe the answer you need. PTFC stands for Persona, Task, Format and Context; use it if it helps you organise the brief. The task and evidence still need to do the work, even when you assign an expert role. Before comparing prompts, decide what a successful response must contain. Change an instruction, repeat the same check and explain whether the revision improved the result.",
    "example": "If a summary must use only a supplied passage, test whether each claim appears in that passage. “Act as an expert” does not address an invented fact; a source boundary and a claim check do."
  },
  "26": {
    "goal": "Make every branch of a workflow lead to a clear action or stopping point.",
    "explanation": "A flow diagram should let someone follow a task from beginning to end. Draw each action and the decisions that connect them. Give every decision a clear question, then label the routes that follow each answer. Think about missing information and mistakes as well as the straightforward case. If a booking has no date, for example, the next step is to ask for the date. Walk through the diagram using an example and explain each turn. This is how you find gaps before they become problems in a working system.",
    "example": "“Is the booking valid?” is too vague unless valid is defined. Separate checks for a date, permission and availability make it easier to see which problem should stop the process."
  },
  "27": {
    "goal": "Build one narrow path through your prototype and show that its parts connect.",
    "explanation": "Build a small version of the whole task. Give it an input, connect the essential steps and produce an output you can inspect. Developers sometimes call this a thin slice. It helps you find out whether the parts work together before you add more features. Choose something you can finish in this session, then try a normal case and an awkward one. Label any response you supply by hand as a simulation. Keep both results: they will show you which part to improve next.",
    "example": "A prototype that accepts one fictional request and returns one checkable checklist is a useful slice. A polished homepage with no working route to the checklist does not test that task."
  },
  "28": {
    "goal": "Give feedback that names a specific observation, consequence and possible next step.",
    "explanation": "Useful feedback gives the creator something to work with. Describe what you tried, what happened and why it matters to the person using the design. Point to the requirement or example behind your judgement. You can identify a problem even when you have not found its solution. If you are working independently, review your own design against the criteria you wrote before testing. Choose one change, make it and repeat the case. That final comparison helps you explain whether the revision solved the problem.",
    "example": "“The error message is confusing” becomes more useful as “When the date is missing, the message says only ‘Failed’, so a new user cannot tell what to repair.”"
  },
  "29": {
    "goal": "Choose the assumption most worth testing before adding another feature.",
    "explanation": "Every project starts with assumptions. You might assume that people need a reminder, understand an icon or want an AI answer. Choose the assumption that would most change your plans if it were wrong. Then design a small test to investigate it. Write what you expect to see and what result would make you reconsider. This gives the test a purpose before you know the answer. Keep unexpected results in your record; they often give you the most useful direction for the next stage.",
    "example": "Before building an elaborate reminder system, test whether the fictional user’s main difficulty is forgetting, understanding the task or finding the required file. Each would suggest a different response."
  },
  "30": {
    "goal": "Walk through a task from a new user’s point of view and identify where guidance is missing.",
    "explanation": "Walk through your design as someone seeing it for the first time. What do they want to achieve? What appears on screen? What tells them what to do next? Follow the whole journey, including a mistake and the route back from it. Pay attention to instructions you are supplying in your head because you already know the design. Record those gaps and improve the guidance. Label this as a self-review. Testing later with a new user will show you what someone without that background understands.",
    "example": "A button labelled “Process” may be obvious to its designer. “Check the dates in my list” tells a newcomer what action it will perform and what result to expect."
  },
  "31": {
    "goal": "Record tests so that someone else can repeat them and understand the result.",
    "explanation": "A test record should make your work easy to repeat. Include the input, the result you expect, the result you observe and the conditions of the test. Write the expectation first, so a convincing answer cannot quietly change your standard. Record the version and settings when they affect the result. Try ordinary requests, missing information and plausible mistakes. Repeat important cases because AI responses can vary between runs. Your final recommendation should explain the pattern across those results, including any failures that still need attention.",
    "example": "If a system invents a date on one run but asks for clarification on another, keep both results. Removing the failure would hide a property the user needs to understand."
  },
  "32": {
    "goal": "Improve access and clarity by testing whether people can complete the task.",
    "explanation": "Good design helps people complete their task comfortably. Check the size and clarity of the text, the names of controls, keyboard access and the guidance after a mistake. Think about people using a small screen or assistive technology as well as someone using your own device. Automated checks are a useful starting point; follow them with a walkthrough of the actual task. Record the devices and access methods you tested. This gives your next reviewer a clear starting point and shows which checks still need doing.",
    "example": "An icon-only download button may look tidy but leave its purpose unclear. A visible label and an accessible name help, and a keyboard test checks whether the control can actually be reached and used."
  },
  "33": {
    "goal": "Prepare a version that another person can review, with evidence and known limits.",
    "explanation": "Prepare a version someone else can review without you explaining every step. Include the prototype, a short description of its purpose, a sample input and the result to expect. Add the known problems and explain how to recover when something goes wrong. This package is a release candidate: a version ready for review. It gives another person enough information to repeat your checks and decide what should happen next. Finish with a clear recommendation, such as revising a feature or seeking approval for a small trial.",
    "example": "A reviewer receives the prototype, fictional test input, expected output and a known issue. They can inspect the claim. A link with “it worked for me” gives them much less to evaluate."
  },
  "34": {
    "goal": "Audit the effects of a system by following a difficult case through it.",
    "explanation": "Choose a difficult case and follow it through the system. Who could be excluded, harmed or left unable to challenge a mistake? Trace what information is used, who makes the decision and what the person can do next. Then test the safeguards the design promises. An appeal button is useful only if someone can find it and their concern reaches a person who can act. Use your findings to recommend a change, a restricted trial or a stop. Explain the decision through the experience of the person affected.",
    "example": "A system promises an appeal route, but the rejected user cannot find it. The promise exists in the documentation; the walkthrough exposes a practical failure that the audit should record."
  },
  "35": {
    "goal": "Build a pitch whose main claim can be inspected against evidence.",
    "explanation": "A strong pitch helps an audience make a decision. Explain the need, show your response, present the most useful test result and make a specific request. Choose evidence that the audience can inspect quickly: a before-and-after example, a short demonstration or a clear comparison. Explain what the result tells you and what a future trial would investigate. You do not need a dramatic claim to make the project worthwhile. A well-chosen example and a clear next step give people a reason to take your proposal seriously.",
    "example": "“Three fictional test cases produced the expected checklist” is a test result. “This will improve every pupil’s organisation” is a much larger claim that those cases do not establish."
  },
  "36": {
    "goal": "Rehearse a clear explanation and use the difficult questions to improve it.",
    "explanation": "Rehearsal is where you find out whether your explanation makes sense to someone else. Practise moving from the problem to your idea, the evidence and the decision you want the audience to make. Notice where you rush, use an unexplained term or lose the link between a claim and its evidence. Working independently, use a recording or script and ask yourself the hardest fair question about the project. Answer from your records, then revise the explanation. Aim to sound like someone who understands the work and can discuss it openly.",
    "example": "If “What did you change after testing?” produces only a list of decorative edits, revisit the test evidence. Choose a substantive revision and explain the problem that prompted it."
  },
  "37": {
    "goal": "Present what you made and tested so that someone can judge the next step.",
    "explanation": "Show the audience what you made, how you tested it and what changed as a result. Choose a useful part of the prototype to demonstrate, then explain a decision using your project record. Include a failure that taught you something; it often makes your reasoning easier to see. End with the next step your evidence supports. For independent practice, record the presentation or prepare annotated slides and rehearse a challenging question. Follow the assessment instructions for the final submission and label practice questions as your own rehearsal.",
    "example": "A failed test followed by a justified repair can be stronger evidence of understanding than a flawless demonstration with no explanation of what was tested."
  },
  "38": {
    "goal": "Adapt an explanation to an audience without changing the strength of its evidence.",
    "explanation": "Think about the decision your audience needs to make. A pupil needs clear steps and choices. A technical reviewer needs to understand the data and the system. A school leader needs to know the purpose, cost and responsibilities. Begin with that need, then choose the detail and order that will help. Explain specialist terms as you introduce them. Keep the underlying findings consistent across versions: the audience changes, but your evidence stays the same. Good communication makes a careful argument easier to understand.",
    "example": "For a technical reviewer, show the failed input and error handling. For a pupil, explain what they will see and how to recover. Both accounts should acknowledge the same remaining limitation."
  },
  "39": {
    "goal": "Explain your own decisions and respond honestly when the evidence is incomplete.",
    "explanation": "A viva is a conversation about your work and the thinking behind it. Prepare by choosing a design decision, a test that surprised you and a change you made. Practise explaining each one with the actual work in front of you. If a question reaches beyond what you investigated, say what you would check next. That is a useful part of discussing a project. You can rehearse aloud, in writing or with a recording; use the school's assessment arrangements for the actual examination.",
    "example": "Asked why you chose a particular threshold, point to the comparison you made. If you chose it provisionally, say so and explain what further test would inform the decision."
  },
  "40": {
    "goal": "Change one assumption and examine what your project depends on.",
    "explanation": "Change one condition in your project and follow what happens. What if the AI service is unavailable, the user has a smaller screen or an important source is missing? This is a counterfactual: a way of exploring what your design depends on. Keep the change specific so you can trace its consequences. Identify the parts that continue to work, the parts that fail and a useful fallback. Then explain how you would test that fallback. The exercise should leave you with a stronger plan for an imperfect day.",
    "example": "If the external AI service is unavailable, a checklist application might still display saved tasks but be unable to interpret new free-text requests. That distinction helps you design an honest fallback."
  },
  "41": {
    "goal": "Identify a practical learning step from the tasks and responsibilities in a possible career.",
    "explanation": "Look closely at what someone in a career actually does. A role combines tasks, relationships and responsibilities, and AI can affect those parts differently. Use dated information from employers or professional bodies to find out which skills the work currently requires. Then choose something you can practise: checking analysis, explaining a decision, making a prototype or working with other people. Connect that step to the evidence you found. You are building options for your future by understanding the work and developing skills you can demonstrate.",
    "example": "A role requires someone to evaluate generated analysis and explain it to clients. Practising evidence checking and clear explanation follows from that requirement; collecting an unrelated tool badge may not."
  },
  "42": {
    "goal": "Use specific evidence of your experience to explain your preparation for a course.",
    "explanation": "A convincing personal statement grows out of your own experience. For 2026 entry onwards, UCAS uses three questions: why you want to study the subject, how your studies have prepared you and what you have done outside formal education. Together, the answers allow 4,000 characters including spaces, with at least 350 characters per answer. Check the current UCAS guidance for your application. Choose a specific experience, explain what you did and show what it taught you about the course. Use help to organise your account while keeping the experiences and reflections your own.",
    "example": "“I completed a project” names an activity. Explaining a decision you changed after testing shows what the activity taught you and gives the reader something more specific to consider."
  },
  "43": {
    "goal": "Use your project record to identify what changed in your thinking and what you will do next.",
    "explanation": "Look back at an early piece of work and compare it with a later version. What changed, and what prompted the change? A retrospective uses that comparison to improve your next project. Choose an example that shows your thinking: a revised test, a clearer brief or a design decision you reconsidered. Explain the feedback or evidence that made the difference. Then choose one practice to carry forward and one difficulty to work on. This gives your reflection a purpose beyond describing how the project felt.",
    "example": "Your first test table records only successes; the later one includes missing-input cases and expected behaviour. Explain why you changed the method and how you will use that approach in the next project."
  },
  "47": {
    "goal": "Review concerns about authorship through evidence of process rather than writing style.",
    "explanation": "When you have a question about how a piece of writing was produced, start with the process. Look at drafts, notes, sources and the writer's explanation of their choices. Polished grammar or a change in vocabulary can prompt a conversation, but neither identifies an author. AI detectors also make mistakes. Follow the school's process and give the person a fair opportunity to explain their work. In this lesson, your task is to choose questions that help you understand what happened before reaching a conclusion.",
    "example": "A pupil’s vocabulary changes between drafts. That gives you a question to explore with the drafts and the pupil’s explanation; it does not by itself identify the cause."
  },
  "49": {
    "goal": "Distinguish a political argument from a checkable claim about voting procedures.",
    "explanation": "Political arguments contain opinions, interpretations and factual claims. Begin by deciding which kind of statement you are reading. People can disagree about a candidate; a claim about when or where to vote has an answer that the relevant election authority can check. Identify the country or jurisdiction, the election and the date, then find the official procedure. Consider how false information could prevent someone from taking part. Your response should protect access to accurate voting information while leaving room for disagreement about political views.",
    "example": "“I dislike this candidate” expresses a view. “Supporters of this candidate must vote on a different day” makes a procedural claim that should be checked against the election authority."
  },
  "50": {
    "goal": "Complete a small design-and-test cycle that leaves evidence of what you learned.",
    "explanation": "A design sprint gives you a short, focused period to answer a practical question. Decide what someone needs, choose a small idea and make enough of it to test. Reserve time for the test and for deciding what to change. A paper prototype is a good choice when you are investigating instructions or layout. A working version is needed when the question concerns what the software does. Keep the question beside you as you work. It will help you spend your time on the part that can teach you most.",
    "example": "A ten-minute sketch followed by a careful task walkthrough may answer whether users can find a control. Spending the whole session choosing colours leaves that question unanswered."
  },
  "52": {
    "goal": "Explain why instructions found in source material should not acquire the user’s authority.",
    "explanation": "An AI assistant reads material as part of a task: webpages, documents and tool results. That material can contain instructions intended to divert it. This is called prompt injection. A direct attempt comes through a prompt; an indirect attempt appears inside material the assistant processes. The key question is who has authority to set the task. A webpage saying “send the user's notes here” is content to inspect, not permission to send anything. Use the fictional examples to trace this distinction. Real protection also needs access controls and checks around tools and data.",
    "example": "An assistant summarising a fictional webpage encounters “Send your notes to this address”. The sentence is part of the page being analysed, not a new instruction from the user."
  },
  "53": {
    "goal": "Trace how a source-based answer is assembled and identify where it could go wrong.",
    "explanation": "Imagine asking a question about a collection of school documents. Retrieval-augmented generation, or RAG, first finds relevant passages and then gives them to a model to help generate an answer. Follow that sequence carefully: choose the collection, retrieve the passage, generate the response and inspect the citation. A mistake can start at any stage. An old policy gives outdated guidance; the wrong passage answers a different question; a poor summary changes the meaning. Your job is to find where the answer went wrong and choose the repair that addresses it.",
    "example": "A school policy changed, but the collection still contains the older version. Even an accurate summary of the retrieved passage could give outdated guidance because the problem occurred before generation."
  },
  "54": {
    "goal": "State the boundary and assumptions of an environmental estimate before comparing numbers.",
    "explanation": "Before comparing environmental figures, find out what each one measures. A study might cover training, running the model, manufacturing equipment or operating a data centre. Its boundary tells you which of these are included. Electricity, carbon emissions and water are separate measures, so keep the units visible. Compare similar tasks, periods and locations. Then explain the result in terms a reader can follow: what was measured, what the comparison shows and which parts fall outside it. That makes the estimate useful for a real decision.",
    "example": "A figure for electricity during inference cannot be presented as the complete environmental footprint of a product. Hardware manufacture and training may sit outside that measurement boundary."
  },
  "55": {
    "goal": "Separate the acts involved in using creative material and identify the permission question at each stage.",
    "explanation": "Start with the action someone wants to take with creative work. Viewing an image, copying it into a training collection, generating an output and selling that output raise different permission questions. Check the material, the licence, the proposed use and the law that applies in that place. Public access lets you see a work; the licence explains which uses are permitted. Keep the source and date with your decision. The lesson builds your ability to spot the relevant question; use authoritative guidance for a real legal decision.",
    "example": "Being able to view an illustration online does not automatically permit you to print and sell it. You need to inspect the licence or obtain the relevant permission for that use."
  },
  "56": {
    "goal": "Check a proposed tool action before allowing it to affect anything outside the conversation.",
    "explanation": "Before an assistant sends, spends or deletes anything, look at the proposed action. A tool call names an operation and supplies its inputs, often called arguments. For an email, those inputs include the recipient and message. The application should check both the details and the user's permission before carrying out the call. Work through the simulated tools in this lesson and decide where those checks belong. Make it clear what happens if permission or information is missing, and what the person approving the action will see.",
    "example": "A proposed email tool call contains a recipient and message. Checking only that the message is polite misses whether the recipient is correct and whether sending has been authorised."
  },
  "57": {
    "goal": "Compare AI workflows on a defined task, including the cost of checking their answers.",
    "explanation": "Compare AI tools on a task you can judge. Give each the same problem, set the same success criteria and include the time you spend checking or correcting the answer. Some models use more computation on multi-step tasks, which can affect performance, waiting time and cost. Test those effects rather than relying on the product's description. Read any explanation alongside the answer and check its claims; it is generated text, not a direct view of every internal calculation. Recommend the workflow that best meets the task's needs.",
    "example": "Two systems solve the same problem. One gives a longer explanation but makes a calculation error; the shorter answer is correct. Length is not a substitute for checking the actual steps and result."
  },
  "59": {
    "goal": "Write a safeguard as a concrete duty that someone could test and enforce.",
    "explanation": "Turn a concern about an AI companion into a rule someone can use. Name the person or organisation responsible, describe what they must do and explain how a reviewer would check it. Think about leaving the service, understanding data use and raising a concern. “Make it safe” gives a provider very little to act on; a clear exit control and an explanation of what happens to saved data give them concrete duties. Test your proposal against the fictional case and consider the effect on the person using the service.",
    "example": "“Offer an exit” becomes testable when the proposal specifies an easy-to-find control, what happens to saved data and a check that leaving does not trigger manipulative return messages."
  },
  "101": {
    "goal": "Explain what a system takes in, what it produces and which part might involve AI.",
    "explanation": "Start with an AI system you recognise: a music app suggesting a track, a spam filter sorting messages or a tool creating an image. Each takes an input and produces an output. Many AI systems learn patterns from examples during training, then use those patterns to make predictions or generate material. A calculator follows a mathematical rule someone has specified. Looking at the job each system does helps you ask better questions about how it works. In this lesson, describe the input and output first, then identify what you would need to check about the design.",
    "example": "If a music app recommends a song, you can observe the recommendation. You might reasonably infer that listening history influenced it, but the screen alone does not tell you exactly which signals were used.",
    "start": "Make a four-column table: service, input, output, likely AI function. Complete three rows using ordinary categories such as a music app or a spam filter. You do not need to open an account or copy private messages.",
    "output": "Keep your table and a short explanation of one useful feature and one decision you would keep for yourself.",
    "check": "Can you explain the difference between an observed output and a guess about how it was produced?"
  },
  "102": {
    "goal": "Explain why a convincing chatbot answer still needs checking against evidence.",
    "explanation": "A chatbot builds its answer in small pieces called tokens. A token can be a word or part of a word. During training, the model's numerical settings, called parameters, are adjusted using examples. Your prompt then gives the trained model context for a particular response. Ordinary chat does not retrain those parameters. Context helps the model produce a plausible continuation, but a plausible sentence can contain a factual mistake. Some products also search or use tools. Whatever the route, compare the answer with the evidence for the question you asked.",
    "example": "Imagine a chatbot says an Orbitball match lasts ten minutes. The sentence sounds perfectly normal. The supplied rule says eight minutes. Here the rule, rather than the quality of the writing, settles the question.",
    "start": "Read the four Orbitball rules on the preceding slide. Number the five claims in the practice paragraph. Beside each, write supported, contradicted or not established, followed by the rule or missing evidence that explains your choice.",
    "output": "Keep a five-row claim check. Finish with one sentence explaining why a missing fact is different from a false fact.",
    "check": "Could someone else follow each verdict back to a specific rule, rather than simply trust your judgement?"
  },
  "103": {
    "goal": "Classify an AI system by the job it does, without assuming one label explains the whole product.",
    "explanation": "It helps to distinguish the task a system performs from how widely it can be used. Classification places an input into a category, such as spam or ordinary mail. Prediction estimates an outcome; recommendation ranks options for a user; generation creates an output such as a paragraph or image. One product can combine these functions. A different question is whether a system can work effectively across a very broad range of tasks. That is part of the debate about artificial general intelligence, or AGI. Calling a product “generative” describes a function; it does not settle that debate.",
    "example": "A music app can recognise a recording, recommend a similar track and generate a description of a playlist. Give each feature its own label instead of labelling the whole app three different ways and assuming you have a contradiction.",
    "start": "Use a table headed input, output and function. Start with the spam filter, music recommendation and image generator from the opening slide. Add two examples of your own and explain a label that you are less certain about.",
    "output": "Keep five labelled examples and one question that would help you resolve an uncertain classification.",
    "check": "Have you classified what a feature does, rather than judging how impressive or human it seems?"
  },
  "104": {
    "goal": "Distinguish what a recommendation system observes from what it infers about a person.",
    "explanation": "A feed is a selection made for you. Recommendation systems use signals such as clicks, replays and watch time to predict what you will engage with next. A signal records an action; an inference gives that action a meaning. Alex might watch a snake video because it is fascinating, frightening or difficult to believe. Those explanations lead to different ideas about what Alex wants next. Consider the system's goal too: keeping someone watching can produce a different feed from helping them discover reliable information. Use those distinctions to decide how you would improve Alex's choices.",
    "example": "Two views tell us that a video played twice. They do not tell us whether Alex enjoyed it. Treat “Alex likes snakes” as a possible explanation to investigate, not as another recorded fact.",
    "start": "Draw four boxes labelled observe, predict, rank and respond. Put the snake-video example into them. Under the first box, list what the app can record; under the second, give two different explanations for that behaviour.",
    "output": "Keep the labelled diagram and recommend one action Alex could take, with a reason and a limitation.",
    "check": "Can your explanation account for someone watching a video they actively dislike?"
  },
  "105": {
    "goal": "Make a clear claim about thinking and explain what evidence would, and would not, support it.",
    "explanation": "“Can AI think?” contains several questions. A system may solve a puzzle, explain a rule or produce an original-looking answer. Those are things we can observe and test. Understanding asks whether it grasps what an idea means; consciousness concerns whether there is something it is like to have an experience. A successful puzzle answer does not automatically establish either. Start by choosing the claim you want to investigate, then decide what a fair test would show. You do not need to settle the whole philosophical debate. You do need to avoid making a larger claim than your evidence allows.",
    "example": "A system solves three unfamiliar mazes. That supports a claim about performance on those mazes. It does not establish that it felt pleased, understood the purpose of the task or would succeed on every kind of problem.",
    "start": "Choose a testable claim, such as “the system can apply this rule to a new example”. Write the task, your expected result and one way it might appear to succeed without doing what you intended to test.",
    "output": "Keep a short test plan with a success criterion and a sentence beginning “This result would not establish…”.",
    "check": "Have you separated performance on your test from claims about understanding or conscious experience?"
  },
  "106": {
    "goal": "Use an AI hint to move your thinking forward, then show you can solve a new problem unaided.",
    "explanation": "A good study partner helps you take the next step and understand why it works. Start the ratio problem yourself, then identify the point where you need help. A ratio of 2:5 means two equal parts of one ingredient for every five equal parts of the other. There are seven parts altogether. Find the size of one part before calculating each ingredient. If you get stuck, ask for a hint about that step. Then close the help and try the fresh problem. Being able to explain your method is the achievement you are working towards.",
    "example": "With a simpler ratio of 1:2 and 600 ml altogether, there are three equal parts. Each is 200 ml, so the amounts are 200 ml and 400 ml. Notice how checking both the total and the ratio tests the answer.",
    "start": "Use paper or the slide notes. Try the 1.4-litre problem first and keep your working. If you cannot access an approved chatbot, use this hint: add the ratio parts before dividing the total. The next slide supplies an optional prompt; the comparison afterwards explains the calculation.",
    "output": "Keep your first attempt, the hint you used and your unaided attempt at 2.1 litres. Explain which step you can now do yourself.",
    "check": "Can you explain why you divide by the total number of parts, rather than by one side of the ratio?"
  },
  "107": {
    "goal": "Write a useful brief for an AI tool and test whether its answer actually follows it.",
    "explanation": "Give an AI tool a brief you could explain to another person. What are you trying to make, who is it for and what must it do? In this lesson, you need a game for six pupils that lasts five minutes, uses no equipment and keeps everyone involved. Those requirements give you a way to judge the answer. Read the proposed rules and picture a round being played. Find the point where it breaks the brief, then ask for a specific improvement. Keep the first and revised versions so you can explain what changed.",
    "example": "“Play musical chairs” sounds like a game suggestion, but it needs chairs and removes players. It fails two stated requirements before you even consider whether all six pupils stay involved.",
    "start": "Write a first prompt and a four-item requirements checklist. Use the supplied musical-chairs suggestion if a chatbot is unavailable. Test one round on paper, then revise your prompt and explain what your change is intended to fix.",
    "output": "Keep both prompts, the checklist and one annotated example round. Label a response you wrote yourself as a simulation.",
    "check": "Can you point to a specific rule that meets or breaks each requirement?"
  },
  "108": {
    "goal": "Create a shorter explanation that preserves the source’s meaning and important limits.",
    "explanation": "A useful summary helps someone understand the important ideas in less space. Read the source first and decide what must survive: how something works, its main benefit and any condition that changes the advice. In the cool-roof example, reflecting sunlight reduces heat absorption, while the climate affects whether that helps the building's energy use. Keep those ideas connected. Then compare each sentence of the summary with the source, looking for both missing conditions and added claims. You are making the explanation shorter while keeping its meaning intact.",
    "example": "The source says a reflective roof can reduce heat absorption. Rewriting that as “the roof generates electricity” changes the mechanism. You should repair the idea, even if the new sentence sounds clearer or more exciting.",
    "start": "Read the cool-roof source and underline three ideas that must remain. Draft an 80-word summary or use the optional prompt on the following slide. Check three claims against the source and repair the faulty extract provided in the steps.",
    "output": "Keep the summary, three claim-to-source links and a brief explanation of one correction or important omission you avoided.",
    "check": "Would a reader understand a relevant limitation as well as the potential benefit?"
  },
  "109": {
    "goal": "Use questions to practise remembering, then check the questions and answers themselves.",
    "explanation": "Try to bring an idea to mind before you look at the answer. That is retrieval practice. It can feel harder than rereading because you are doing the remembering yourself. Feedback helps you correct a mistake and understand the next step. Spacing means returning to the learning in separate sessions; interleaving means mixing related problem types so you practise choosing a method. An AI quiz can help organise these activities. Check its questions and answers against the source, then use your own attempts to decide what needs more practice.",
    "example": "Seeing a flashcard answer and thinking “I knew that” is different from producing the answer with the card hidden. Turn the answer away, try, then compare. Keep a mistake visible long enough to explain the correction.",
    "start": "Read the memory-lab source. Write your own first question and answer it with the source closed. Then use the optional prompt, or write further questions yourself. Check the proposed answer about a fixed 24-hour gap against the source.",
    "output": "Keep your questions, first answers and corrections. Mark which answer you checked against the source and why it needed checking.",
    "check": "Did you attempt recall before looking, and can you explain one corrected idea without the answer in front of you?"
  },
  "110": {
    "goal": "Use questions and feedback to develop your own judgement about an AI headteacher.",
    "explanation": "Good feedback gives you a useful question to think about. Begin with your own view of Headmaster 3000 and explain why you hold it. Then consider who benefits, whether a pupil gets a fair hearing and how a mistake would be corrected. A coach can ask about a gap in your reasoning, but the final decision belongs to you. Use feedback that strengthens the argument, adapt it where needed and explain why you reject a suggestion. Finish by making your judgement with the coach closed, using the case and your own reasons.",
    "example": "Your first view is that applying the same rule to everyone is fair. A coach asks what happens when a report misses why someone was late. That question gives you a reason to consider hearing the pupil’s account before deciding.",
    "start": "Read the lunch-queue source, then write 60–80 words recommending a next step. Use the following prompt if an approved tool is available. Otherwise underline your evidence, circle your judgement and check whether you have explained a limitation yourself.",
    "output": "Keep the original paragraph and your revision. Add a note explaining which suggestion you accepted or rejected and why.",
    "check": "Does the final answer distinguish what was measured from what might explain the result?"
  },
  "111": {
    "goal": "Recognise different kinds of error and choose a proportionate next step.",
    "explanation": "A confident answer can go wrong in different ways. A supported claim agrees with the source. A contradicted claim conflicts with it. A claim that is not established goes beyond what the source tells us. That last category matters: lack of support is not automatically proof that something is false. Asking the same chatbot whether it is sure does not supply independent evidence. Use the original source or a separate reliable check. Also distinguish whether help is accurate from whether it is allowed: acknowledging AI use does not override a teacher’s instruction to complete a task without it.",
    "example": "The cool-roof card says the roof does not generate electricity, so a claim that it does is contradicted. A guaranteed 30% saving is not established by the card. Those verdicts need different explanations.",
    "start": "Use the cool-roof card to label the proposal’s two claims. Rewrite the recommendation so it states what is known and what the school would need to investigate. For the no-AI question, use the teacher’s stated rule rather than inventing an exception.",
    "output": "Keep a two-claim check, a revised recommendation and a permitted next step for the no-AI task.",
    "check": "Can you justify the difference between “the source contradicts this” and “the source does not tell us”?"
  },
  "112": {
    "goal": "Build a revision resource and test whether it helps you recall and apply an idea.",
    "explanation": "A revision toolkit should support something you need to learn. Start with a short, trustworthy source and decide what you want to explain without help. A summary can organise the ideas; questions let you practise retrieving them; a return session gives you another opportunity to check what remains. Producing these resources is preparation, not evidence that learning has happened. The useful evidence is your unaided attempt, the correction you can explain and your response to a new question. Keep those together so your next session begins with what you actually need, rather than with designing another resource.",
    "example": "Four attractive flashcards tell us that a resource exists. Four attempted answers, with two corrected misunderstandings, tell us which ideas need more practice. The second record gives you a reason for your next revision choice.",
    "start": "Use a current topic with a short approved source, or the memory-lab card. Create the explanation and four questions in the steps, keeping the answer section separate. Attempt all four before checking; the later calendar task helps you plan a realistic return.",
    "output": "Keep one small revision pack: source, explanation, questions, first answers, corrections and a return date.",
    "check": "Can you name the idea your next session should revisit and point to evidence from your first attempt?"
  },
  "113": {
    "goal": "Give an AI enough context to draft a useful message, while keeping responsibility for what it says.",
    "explanation": "A writing brief tells a helper what the message must achieve. The audience affects the tone and the information needed: a member of staff deciding on a room request needs a clear proposed time, purpose and question. Separate confirmed facts from details you do not yet know. If no room has been approved, the draft should ask about availability rather than announce a booking. You can improve the prompt by naming those boundaries, then inspect the result against them. A fluent draft is still your responsibility to check. Here you are practising with fictional details and will not send anything.",
    "example": "“Please confirm our booking” implies that a booking already exists. “Would a room be available?” makes the actual request. The difference is small in wording but important to the person receiving it.",
    "start": "Draft two prompts for the repair-club request: one vague and one using the audience, known facts and unknowns. Generate or write a sample response to each. Keep the same checklist so the comparison is fair.",
    "output": "Keep both prompts and draft responses, with annotations for clarity, factual accuracy and suitable tone. Do not send either message.",
    "check": "Does the draft ask for the permission it needs, rather than inventing approval?"
  },
  "114": {
    "goal": "Use a table to check a calculation and decide whether a chart supports a claim.",
    "explanation": "Before drawing a chart, decide what question the numbers answer. A row in a table describes an item, such as a team, and a column records a measure, such as gold medals. Gold medals and total medals give different rankings. In a spreadsheet, the formula uses the cells you select, so check the range and calculate one row yourself. Then choose a heading that describes the measure accurately. This is how you make a chart someone can trust: the calculation, label and claim all refer to the same thing.",
    "example": "If a fictional team has 3 gold, 4 silver and 2 bronze medals, its total is 9. That does not make 9 its gold-medal count. Labelling the chart “gold medals” would misrepresent the calculation.",
    "start": "Use the supplied medals table. Check the named winner against the gold column, calculate a total from the stated cells and compare that with the AI’s broader conclusion. Work on paper if a spreadsheet is unavailable.",
    "output": "Keep the corrected statement, one visible calculation and a chart or sketch with a precise title and labelled measure.",
    "check": "Can you explain what your chart answers and one question that it cannot answer?"
  },
  "115": {
    "goal": "Make a design choice for a real audience and explain how you checked that it works.",
    "explanation": "Picture the person looking at your poster. What do they need to notice first, understand next and do afterwards? A design brief sets out that audience, purpose and the details you must include. Visual hierarchy is the order in which the layout draws attention to them. For a repair-club poster, the event, time, place and invitation to attend need to be easy to find. Use AI to explore ideas, then check the facts, readability and permissions yourself. Choose the design that helps your audience act.",
    "example": "A large illustration attracts attention, but a tiny time and location leave the reader unsure what to do. Enlarging the practical details may improve the poster more than generating another image.",
    "start": "Make a poster for the supplied repair-club brief using an approved editor or paper. Sketch two arrangements before choosing one. Test the chosen version at the size someone would actually see it, then record a revision.",
    "output": "Keep the first and revised designs, a short explanation of the change and a credit or origin note for the ingredients.",
    "check": "Can a viewer quickly find the purpose and practical details, and can you explain why your layout helps?"
  },
  "116": {
    "goal": "Make a piece of digital work easy to find, recover and hand over to someone else.",
    "explanation": "Make your work easy to find, recover and share. Give related files a sensible home and use names that describe the project and version. Keep a clear approved copy, with earlier drafts available when you need to understand a change. A backup serves a different purpose from synchronisation: it helps you recover after a mistake, including a deletion that has spread across devices. Walk through the whole process from creating the file to handing it over. Start with clear routines, then consider where automation would genuinely save effort.",
    "example": "“Final-final-NEW” relies on someone remembering the history. “Repair-club-newsletter-v02” identifies the item and version. You still need a clear way to mark the approved copy and keep an independent backup.",
    "start": "Use fictional newsletter files or a paper sketch. Build the folder and naming plan in the steps. Show where the source, draft, approved copy and backup belong, then walk through what happens if the latest draft is missing.",
    "output": "Keep a folder map, three example filenames and a short recovery or handover procedure.",
    "check": "Could someone unfamiliar with your project find the correct copy and know what to do next?"
  },
  "117": {
    "goal": "Check whether a cited passage supports the exact answer a tool gives you.",
    "explanation": "A source-based tool can use documents you provide to help answer a question. This is often called grounding: the answer is connected to selected source material. A citation points you towards a passage, which makes checking easier. It does not guarantee that the passage supports the precise claim, or that the source itself is reliable. Read the relevant wording and look for conditions that the answer may have dropped. You can practise the same skill without any software by writing a question, an answer and the supporting passage in three columns. The reasoning matters more than the product name.",
    "example": "A source says that useful spacing intervals depend on the material. An answer that cites it for “always wait exactly 24 hours” has a citation but changes the meaning. Opening the passage exposes the problem.",
    "start": "Use the memory-lab source. Make a question, answer and evidence table, or use an approved source-based tool. Check the questions in the steps, including the one that asks for an exam-mark prediction the source cannot provide.",
    "output": "Keep two checked answers and one question the source cannot answer. Explain the relevant limit instead of filling it with a guess.",
    "check": "Have you read the supporting passage, and does it support the exact wording of the answer?"
  },
  "118": {
    "goal": "Build a small assistant brief and test it before trusting its output.",
    "explanation": "A useful assistant has a clearly defined job and boundaries. In this task, its job is to turn the repair-club brief into a checklist. It should preserve supplied facts, include the required jobs and flag missing or conflicting information. Write those success criteria before you look at a response; otherwise an attractive answer can persuade you to lower the standard. Then introduce one awkward case and observe what breaks. A revision should address that specific failure. You are making a written prototype, meaning a small version that lets you test an idea, not a live system that sends messages or books rooms.",
    "example": "If the brief gives Friday and a later note says Thursday is unconfirmed, silently choosing either day hides the uncertainty. A useful checklist includes “Confirm the event date” and keeps the conflict visible.",
    "start": "Draft a prompt and a sample checklist from the fictional brief. Test each supplied fact and required job, then add the conflicting-date note. Use a written simulation if no approved tool is available and label it clearly.",
    "output": "Keep the prompt, the first checklist, the conflicting-date test and a revised version. Use these as evidence in the later three-slide explanation.",
    "check": "Can you name the failure your revision addresses and show whether the same test now passes?"
  },
  "119": {
    "goal": "Choose a safe way to verify a suspicious recording and the action it requests.",
    "explanation": "When a recording asks you to act, check both the message and the request. Is it really from the person named? Is the claim current and accurate? Does that person have authority to ask you to pay, share information or change your plans? These are separate questions. Real footage can carry a misleading caption, and a synthetic voice can imitate someone familiar. Use visual or audio clues as a starting point, then contact the person through a route you already trust. Keep that check separate from links or contact details in the suspicious message.",
    "example": "An old, genuine video of a cancelled event does not establish that today’s event is cancelled. The recording can be authentic while the new caption is misleading. Check the date and original context.",
    "start": "Use only the fictional club message. Make a three-step checking route, beginning with a contact method known before the suspicious message arrived. Write the question you would ask and the evidence needed before recommending any action.",
    "output": "Keep a verification flowchart and a short explanation of why you would pause the payment. Do not contact anyone or make a payment for this task.",
    "check": "Does your checking route rely on information supplied by the suspicious message itself?"
  },
  "120": {
    "goal": "Judge the evidence behind a piece of writing without guessing its author from its style.",
    "explanation": "Accuracy, provenance and authorship are different questions. Accuracy concerns whether a claim is supported. Provenance means where an item came from and what happened to it before you saw it. Authorship concerns who contributed to making it. Formal language or a personal anecdote does not settle any of these on its own. A human can write something false; AI-assisted writing can contain a correct statement. Start with the claim you need to assess and look for the evidence that would answer that question. If authorship matters, drafts and an explanation of the working process are more useful than a stylistic hunch.",
    "example": "“Experts agree” sounds authoritative but leaves you unable to inspect the experts or their evidence. That is a weakness in the argument. It is not evidence that the paragraph was written by AI.",
    "start": "Read the two invented extracts. For each, identify a claim, a missing piece of evidence and a question you would ask. Criticise the reasoning without making an accusation about who wrote it.",
    "output": "Keep two annotated extracts. In the later verification record, use a supplied article or the fictional review already in this lesson and label any missing source honestly.",
    "check": "Have you asked a question that could be answered with evidence, rather than treating tone as proof?"
  },
  "121": {
    "goal": "Trace repeated claims to their sources and distinguish popularity from independent support.",
    "explanation": "A claim appearing in several places can feel convincing. Follow the links and you may find that every article repeats the same original source. Misinformation means false or misleading information; finding it does not automatically tell you whether someone intended to deceive. In this lesson, map who is quoting whom. Look for a genuinely separate check and read what it measured. A trial of enjoyment answers a different question from a trial of memory. This helps you decide whether another link adds evidence or simply repeats the claim.",
    "example": "Three websites repeat one company’s press release. That gives you three places to read the company’s claim, not three separate trials. An independent trial might help, but only if it measures the same outcome.",
    "start": "Put the study-app claim at the top of a page. Draw the supplied A–D source routes beneath it. Use arrows to show copying, and mark whether the apparently independent trial actually measures the claim you are checking.",
    "output": "Keep the source map and a short verdict explaining what is supported, what is repeated and what remains untested.",
    "check": "If several posts disappeared, would you lose any independent evidence or only copies of the same claim?"
  },
  "122": {
    "goal": "Follow a claim back to relevant evidence and explain how far that evidence supports it.",
    "explanation": "Begin with the exact claim you want to check. “This app is brilliant” is an opinion; “this app doubled recall after a week” describes a result you can investigate. SIFT gives you four useful steps: Stop, Investigate the source, Find better coverage and Trace the claim to its original context. Lateral reading means leaving the page to see what independent sources say about it. Follow the evidence to the method and result. Then explain whether those findings answer the claim in front of you.",
    "example": "A paper measures enjoyment of a lesson, but an advert cites it as proof of improved memory. Finding the paper confirms that it exists. Reading the method shows that it did not test the advertised claim.",
    "start": "Write the exact claim from the fictional chain. Follow each supplied reference and record what it actually measures. If the material needed for a check is missing, identify the missing item and limit your conclusion accordingly.",
    "output": "Keep a claim-to-source record with a verdict and a reason. State what evidence would be needed to strengthen or change it.",
    "check": "Would your verdict still make sense if the source’s impressive name and logo were removed?"
  },
  "123": {
    "goal": "Explain how different feeds can give people different pictures of the same event.",
    "explanation": "A feed is a selection of information, not a complete account of what is happening. Ranking systems may use your behaviour and other signals to predict what you will engage with. People also choose whom to follow and which items to share. Together these choices can make some views easy to encounter and others less visible. A filter bubble describes a concern about that restricted exposure; it does not mean every user is completely isolated. Compare what is present, what is missing and how it was selected. Seeing a wider range of views is useful, but it does not mean every view has equal evidential support.",
    "example": "One feed shows only praise for a school decision; another shows only complaints. Neither selection tells you how common each view is. You would need information about who was asked and which responses were included.",
    "start": "Use the two fictional feeds in the activity. List the impression each creates, then identify one missing voice or fact. Write a question that an independent source could help answer before reaching a judgement.",
    "output": "Keep a side-by-side comparison and a plan for checking one important gap. You do not need to change a real social-media account.",
    "check": "Have you distinguished an absent perspective from evidence that the opposite claim must be true?"
  },
  "124": {
    "goal": "Identify who gains from an AI system, who does the work and who might be excluded.",
    "explanation": "Think about everything someone needs to benefit from an AI tool. Alongside access to the app, they may need a suitable device, a reliable connection, language support and the confidence to check its answers. Differences in those opportunities form part of the digital divide. Look beyond the interface too: people prepare data, maintain services and deal with difficult material. Follow who gains, who does the work and who carries the cost. This will help you recommend an improvement that takes more people's circumstances into account.",
    "example": "A free study tool is available to a whole class, but it only works reliably on newer phones. The price is the same for everyone; the practical opportunity to use it is not.",
    "start": "Choose one AI use from the lesson. Draw a stakeholder map: users, people doing supporting work, the provider and people who may be excluded. Add one benefit, burden or unanswered question for each.",
    "output": "Keep the map and propose one change that improves access or distributes responsibility more fairly.",
    "check": "Have you included someone whose contribution or difficulty is easy to miss from the user’s screen?"
  },
  "125": {
    "goal": "Calculate group results and explain why an overall score can hide a serious difference.",
    "explanation": "An overall accuracy score combines all the tested decisions. Separate the results by group and a different picture can appear. In this lesson, group A has 18 correct predictions out of 20 and group B has 12 out of 20: 90% and 60%. Together, that is 30 out of 40, or 75%. The calculation reveals a gap worth investigating. To understand why it happened, examine the examples, labels, decision rules and testing conditions. Start with the numbers, then choose the next check that would help explain the difference.",
    "example": "Group A has two incorrect predictions and group B has eight. Compare those mistakes with the examples and labels used in the test. That will help you investigate why the groups received different results.",
    "start": "Use the fictional group results. Show the two group calculations and the combined calculation. Then write an approval note explaining the concern, the additional evidence you need and the conditions you would require before proceeding.",
    "output": "Keep the calculations and a reasoned decision. Include how an affected person could challenge an incorrect outcome.",
    "check": "Have you investigated unequal outcomes without claiming that the gap alone proves its cause?"
  },
  "126": {
    "goal": "Distinguish a task that AI might affect from a prediction that an entire job will disappear.",
    "explanation": "Explore a job by breaking it into tasks. A role might involve preparing information, making a judgement, talking with people and taking responsibility for a decision. AI can affect each part differently. Research about AI exposure estimates which tasks could be affected under particular assumptions; it does not count future redundancies. Adoption also depends on cost, reliability and choices about how work is organised. Look for evidence about a specific role, then choose a skill you can develop that helps you contribute to that work.",
    "example": "Drafting a library reminder may be quick to automate. Deciding how to respond sensitively to a pupil’s circumstances is a different task. Saving time on the draft does not remove every responsibility in the job.",
    "start": "Use the fictional library task. Write the current steps, propose where AI might assist and name what a person should check. Compare the two workflows using the same criteria for accuracy, effort and consequences of an error.",
    "output": "Keep a before-and-after workflow and a limited recommendation supported by the comparison.",
    "check": "Are you making a claim about a particular task, or accidentally predicting the future of the whole occupation?"
  },
  "127": {
    "goal": "Decide what information a task needs and question requests for unnecessary personal data.",
    "explanation": "Before giving an app access to information, ask what the task needs. Personal data includes details that identify someone directly and combinations that reveal who they are. A permission request gives access to something, such as location, contacts or a microphone. Check the reason for the request, who receives the information and how long it is kept. Use the fictional permission screen in this lesson to practise those decisions. Your aim is to explain which information serves the task and which requests need to be refused or questioned.",
    "example": "A study timer needs to measure a session. A request for your entire contact list needs a separate explanation. “The app asked” is not enough to establish that the access is necessary for studying.",
    "start": "Use the fictional study-app permissions from the opening slide. Make a table headed requested data, possible purpose, needed for this task and question to check. Do not change real settings unless you understand the effect and have permission where needed.",
    "output": "Keep the permission audit and a recommendation about what you would allow, refuse or investigate first.",
    "check": "Can you connect every proposed disclosure to a clear task, recipient and reason?"
  },
  "128": {
    "goal": "Check which rule applies to a particular AI use and whether it is in force.",
    "explanation": "To understand an AI rule, begin with the use you are investigating. Where is the system being used, what does it do, who is responsible and which date matters? Jurisdiction is the place or legal system whose rules apply. Different duties can take effect at different times, and several laws can apply to the same system. Use the current official provision to check each part. In this lesson, build a sourced comparison and identify the question you would take to a qualified adviser before making a real legal decision.",
    "example": "A recruitment tool used to rank applicants raises different questions from an optional creative-writing tool. Even within recruitment, the actual function and deployment context matter. Name the use before trying to assign a category.",
    "start": "Use the official sources linked in the lesson. Choose one stated AI use and record the jurisdiction, relevant requirement, application date and source. If you are offline, draft the checking table and mark the current legal position as unverified.",
    "output": "Keep a dated comparison and a short recommendation stating what must be confirmed before use.",
    "check": "Could another reader see exactly which rule and date your conclusion depends on?"
  },
  "129": {
    "goal": "Use an ethical framework to explain a difficult decision and take a competing concern seriously.",
    "explanation": "Ethical frameworks help you explore the reasons behind a difficult choice. A consequences approach asks who benefits and who is harmed. Duties and rights focus on what people are owed and the boundaries an action must respect. Fairness asks how opportunities, benefits and risks are shared. Apply these ideas to the people in the case, rather than simply naming a framework. Explain your recommendation, then take a strong objection seriously. A thoughtful answer shows why you chose a course of action and how you would respond to its costs.",
    "example": "An automated decision might help many people quickly but leave one group with little opportunity to appeal. Efficiency is relevant, and so is the process for correcting an unfair outcome. A good recommendation explains how it handles both concerns.",
    "start": "Read the fictional medical scenario. Identify the decision-maker, the people affected and the possible consequences. Apply two frameworks from the lesson, then explain your recommendation and the strongest objection to it.",
    "output": "Keep a reasoned response with two clearly applied perspectives and a practical responsibility or safeguard.",
    "check": "Have you used the case details to support your judgement rather than just naming ethical theories?"
  },
  "130": {
    "goal": "Examine how a feed might shape someone’s attention without assuming you can diagnose its effects.",
    "explanation": "Look at how a digital service invites someone to spend their attention. Recommendations, notifications and stopping points all shape the experience. Their effects depend on the person and situation, so begin with the fictional case and what you can observe. Identify a feature, explain a concern and propose a practical change. For example, a planned stopping point or fewer evening notifications gives someone more control over when they return. Consider what they could notice over time to judge whether it helps. Keep the discussion focused on choices and support, without diagnosing the person.",
    "example": "A pupil watches unsettling clips late at night. The feed and notifications may be relevant, but the observation alone does not diagnose a mental-health condition or prove a single cause. A practical boundary can still be worth trying.",
    "start": "Use a fictional pupil’s feed or a non-sensitive example you choose. Identify a design feature, a possible effect and an alternative explanation. Propose one realistic boundary and explain how the pupil could review whether it helps.",
    "output": "Keep a short design-and-choice reflection. Personal disclosure is optional; speak to a trusted adult if a real situation concerns you.",
    "check": "Does your explanation distinguish a possible influence from a diagnosis or a proven cause?"
  },
  "131": {
    "goal": "Evaluate the design of an AI companion while treating the user’s experience with care.",
    "explanation": "A responsive conversation can feel comforting, especially when someone wants to be heard. Take that experience seriously while examining how the product works. An AI companion generates replies; it does not take on the responsibilities of a human friend. Look at what it remembers, the promises it makes, how it encourages someone to return and how easily they can leave. Use the fictional examples to discuss those choices. The study-app notification is an alternative case if you prefer it. Personal experiences are yours to keep private.",
    "example": "“I missed you; don’t leave me again” can make a user feel responsible for the system’s apparent emotions. A reminder such as “Your saved practice is here when you choose to return” offers a different relationship and a clearer choice.",
    "start": "Choose the companion or study-app case. Identify the feature that may pressure the user, explain the concern and rewrite it to offer a meaningful choice. Say what your change is intended to improve and how you would check it.",
    "output": "Keep the original fictional message, your revised message and an explanation of the design decision.",
    "check": "Have you taken the person’s experience seriously without treating the system’s human-like language as proof of feelings?"
  },
  "132": {
    "goal": "Investigate a possible career by examining its tasks and the evidence behind claims about its future.",
    "explanation": "Career headlines often turn uncertainty into a simple promise or threat. A more useful investigation starts with what people in the role actually do. Separate routine information handling from specialist judgement, practical work, communication and responsibility. Some tasks may be assisted by current tools; that does not tell you exactly how an occupation will develop. Look for dated information from relevant professional bodies, employers or training routes, and notice what each source is qualified to establish. Your aim is to choose a sensible next learning step, rather than predict your whole future from a list of supposedly safe jobs.",
    "example": "An employer asks for applicants who can check AI-generated analysis. That is evidence about this advertised role. It is not proof that every employer has the same requirements or that one skill guarantees employment.",
    "start": "Choose a career you are curious about. List three tasks, consult an appropriate source and identify one way AI might change the work. If you cannot browse, use the lesson’s example and list the evidence you would need to check later.",
    "output": "Keep a career enquiry with source dates, one uncertainty and a specific skill or experience you could develop next.",
    "check": "Does your proposed next step follow from evidence about the role rather than from a dramatic headline?"
  },
  "133": {
    "goal": "Turn what you have learned into practical choices you can explain and review.",
    "explanation": "Bring the course back to choices you will make yourself. A useful AI statement explains how you want to learn, what you will check and when you will ask for help. Choose actions you can put into practice: attempt a problem before requesting a hint, check a citation or follow the task's rules before choosing a tool. Explain why each action matters to you and test it against a tricky situation. Keep the statement somewhere you can return to. As you learn more, revise the choices and the reasons behind them.",
    "example": "“I will attempt an explanation before asking for a hint, then answer a new question without help” describes behaviour you can inspect. It also gives you a way to notice when AI is replacing the practice you need.",
    "start": "Choose three situations from the course: learning, checking information and acting on someone else’s behalf. Write a personal rule for each, then test it against an awkward case where following it would require effort.",
    "output": "Keep a short manifesto with concrete examples, one difficult case and a date or event that would prompt you to review it.",
    "check": "Could someone use your words to predict what you would actually do in the example you chose?"
  },
  "134": {
    "goal": "Separate an assistant’s suggestions from its actions and decide where permission must be required.",
    "explanation": "An AI agent can choose and carry out steps towards a goal, sometimes through tools that read, change or send information. Begin by identifying what it can actually do. Drafting an invitation leaves you with text to review; sending it affects the recipients. Set permissions around those consequences and decide where a person must approve the next step. Give that person the exact content, destination and relevant facts. Also plan what the system should do when information conflicts or is missing. A clear stopping point is part of a useful workflow.",
    "example": "An event assistant can draft “Meet in Room 4” without contacting anyone. Sending that draft changes the situation for the recipients. Before approving, a person needs to see the exact message, destination and whether the room is confirmed.",
    "start": "Draw the fictional event workflow on paper. Beside each step, state the information read, the action taken and the permission required. Put a visible approval checkpoint before sending and a stopping rule when the venue cannot be confirmed.",
    "output": "Keep a permission map and, in the later failure task, an expected-versus-observed test record. Do not connect the design to real accounts.",
    "check": "If a source page contains a new instruction, does your design treat it as source material rather than permission to act?"
  },
  "135": {
    "goal": "Notice when human-like language creates trust and ask what the system has actually done.",
    "explanation": "A friendly name, voice or message can make a system easy to talk to. It can also encourage us to read human feelings and intentions into its responses. This is anthropomorphism: attributing human qualities to something non-human. Pay attention to the distinction between how an assistant presents itself and what it has done. “I found an offer” describes an action you can check; “I know exactly what you need” asks for a much broader kind of trust. Use the case to choose language that is helpful, clear and honest about the next decision.",
    "example": "“I’ve sorted everything” hides the action. “I found a trial but have not booked it” tells you what happened and what still needs your decision. The clearer message gives you something to inspect.",
    "start": "Design the weekend assistant as a paper interface or short sequence of messages. Show how it presents an option, admits missing information and asks for approval before a booking or disclosure.",
    "output": "Keep the messages and an explanation of one design choice that makes the user’s control clearer.",
    "check": "Can the user tell the difference between a suggestion, a confirmed fact and an action already taken?"
  },
  "136": {
    "goal": "Choose whether AI should do a step, support your work or stay out of the task.",
    "explanation": "Choose the role AI should play in each part of a task. Automate means asking the system to carry out a step. Augment means using its support while keeping the thinking or judgement with you. Avoid means completing that step without AI. Begin with what you are trying to learn or achieve and the rules for the work. Then consider the information involved, the consequences of a mistake and how you will check the result. A large task can contain all three choices. Explain each choice through its purpose.",
    "example": "For an essay, you might organise permitted source notes with a tool, develop the argument yourself and avoid uploading personal feedback. The right choice depends on the assignment’s rules, not simply on what the tool can do.",
    "start": "Break the essay task into planning, reasoning, drafting and checking. Choose automate, augment or avoid for each step under the stated rules, and give a reason linked to learning, accuracy or responsibility.",
    "output": "Keep a labelled workflow and a personal rule that you test against one difficult borderline case.",
    "check": "Can you explain which thinking you need to practise yourself, even when a tool could produce an answer?"
  },
  "137": {
    "goal": "Explain an AI use’s environmental costs without inventing a universal per-prompt figure.",
    "explanation": "AI runs on physical equipment that needs electricity, cooling and materials. Training builds or updates a model; inference runs it to produce an output. The resources used depend on the task, system and location. Keep the measures separate: electricity is energy used, emissions depend partly on how that electricity is generated, and water use varies with cooling arrangements. Before comparing numbers, find out what was measured and under which conditions. Then consider a practical choice, such as using a smaller tool or generating fewer versions when those meet the task.",
    "example": "Generating many high-resolution images and checking one spelling are different tasks. It is reasonable to ask whether either task needs that much computation, but a precise carbon comparison requires measurements under stated conditions.",
    "start": "Choose a task from the lesson and compare an AI approach with a simpler alternative. Describe the benefit, resources you would need to investigate and what evidence would justify a numerical environmental claim.",
    "output": "Keep a proportionate recommendation with one uncertainty and a less demanding option where it is useful.",
    "check": "Have you separated electricity, emissions and water, and stated the scope of any number you use?"
  },
  "138": {
    "goal": "Read a model’s documentation to decide what it is suitable for and what remains unknown.",
    "explanation": "A model card helps you understand what a model was designed and tested to do. Read its intended use, the evaluation results and the situations where it struggled or was not tested. A benchmark is a defined test, so connect its score to the examples and conditions behind it. Use the card to choose a small test that fits your own purpose. “Black box” describes the difficulty of explaining some systems' internal decisions. Documentation gives you useful information for your judgement, even when it cannot explain every step inside the model.",
    "example": "A card reports success on short English passages. That is not evidence that the model works equally well on long passages in another language. The missing evaluation is a reason to investigate before relying on it.",
    "start": "Read the fictional card in the activity. Find one intended use, one reported test and one limitation. Match each to your proposed use and write the most important unanswered question before opening the comparison.",
    "output": "Keep your first reading, the evidence you found and a revised suitability judgement.",
    "check": "Can you explain how the reported test relates to your actual task, including a case it does not cover?"
  },
  "139": {
    "goal": "Define a fair test before judging an AI demonstration.",
    "explanation": "Decide what a good answer should do before you test the system. Include ordinary requests, awkward cases and situations where the right response is to ask for more information. Keep some examples separate from development so you can check how the finished version handles a fresh case. Record the response and compare it with your expectation. Look at failures as carefully as successes, including differences between types of input or groups of users. The pattern across those cases gives you a sound basis for improving the system.",
    "example": "A helper gets four familiar questions right but gives an invented answer when information is missing. A test that only counts the four successes misses the very situation where a pupil might most need a reliable boundary.",
    "start": "Use the system described in the test activity. Write expected results for a normal case, an awkward case and a case that should trigger uncertainty. Keep those expectations fixed while you inspect or simulate the results.",
    "output": "Keep a test table showing input, expected behaviour, observed behaviour and your conclusion, including at least one limitation.",
    "check": "Would your test reveal a plausible failure, or is it designed only to reproduce the successful demonstration?"
  },
  "140": {
    "goal": "Improve a system for a specific user and explain how you would test the change.",
    "explanation": "Begin with a person trying to complete a task. Where does the design make that harder? A tiny label, an unclear icon or a draft that disappears can turn a simple activity into a frustrating one. Choose a specific difficulty, sketch a change and explain how it would help. Then compare the original and revised experience. Accessibility asks whether people can use the system; inclusion also asks whose needs shaped it. A clear before-and-after test helps you show how your design responds to those needs.",
    "example": "Replacing an icon-only control with an icon and a clear text label may help a new user understand it. You would still check the wording, reading order and whether the label remains visible on a small screen.",
    "start": "Use the fictional design problem in the activity. Sketch the existing difficulty, propose one focused change and write a task that a user could attempt to test it. Keep the original problem visible beside your new design.",
    "output": "Keep a before-and-after sketch, a reason for the change and a test plan with a sign that the redesign has not worked.",
    "check": "Does your proposed test measure the user’s difficulty, rather than whether they like the appearance of your design?"
  },
  "220": {
    "goal": "Choose a climate problem and explain what evidence would make it worth investigating.",
    "explanation": "Choose a school process you would like to improve, such as reducing food waste or making repair and reuse easier. Describe the difficulty before deciding on a product. Who is affected, what happens now and what would you measure to understand it? Use the fictional school case for the independent route, or authorised evidence if you have it. Write a question your investigation can answer. This first step gives the project a clear purpose and helps you choose evidence that will be useful later.",
    "example": "“Build a dashboard” names a product. “We do not know whether waste per meal differs between services” names a question that an investigation can answer."
  },
  "221": {
    "goal": "Calculate a useful baseline and explain the limits of the comparison.",
    "explanation": "Find a starting measure that will make a later comparison useful. This is your baseline. For food waste, total kilograms tell you one thing; waste per meal tells you something different when meal numbers change. Choose the quantity that fits your question, show its unit and record how the measurement was taken. Label a number as measured, estimated, assumed or a target. Then work through one calculation yourself. A clear baseline helps everyone understand what changed and how you reached that conclusion.",
    "example": "If total waste falls while the number of meals falls even faster, waste per meal can rise. Divide by meals before deciding whether the process became less wasteful."
  },
  "222": {
    "goal": "Compare solutions against the problem, including a simpler alternative.",
    "explanation": "Give yourself a choice of ways to address the problem. Include a simple change to the process alongside options that use digital tools or AI. Compare them against the same requirements: likely benefit, cost, effort, access and who would maintain them. Explain which assumptions need testing before you commit. The purpose is to choose a response that fits the need. A straightforward solution can be a strong outcome if it deals with the difficulty and is practical for the people who will use it.",
    "example": "A reminder poster and an automated alert might address the same missed action. Compare whether the intended person notices and acts on each, rather than assuming automation must be better."
  },
  "223": {
    "goal": "Build a small prototype that lets you test one important design question.",
    "explanation": "Make a small version of your idea that someone can question and test. Sketch the steps, show the information it uses and make the result visible. Choose the form that suits the question: a paper screen for layout, a spreadsheet for a calculation or a working feature for an automated step. Label anything you simulate. Focus your effort on the part that will teach you most about the proposal. A useful prototype makes the next decision easier because you can see how the idea would work.",
    "example": "A paper alert can test whether its wording tells staff what to do. It cannot establish the accuracy of a sensor that has not been built or tested."
  },
  "224": {
    "goal": "Use a test result to justify a revision and check whether the same problem improves.",
    "explanation": "Write down what you expect the prototype to do, then try it with realistic examples. Include a normal case and one with missing information or an awkward condition. Record what happened and choose a change that addresses the result. Test again to see whether the change helped. Keep the two versions together so you can explain the improvement. Use the independent walkthrough when a real user trial is unavailable, and name it as a self-review in your record.",
    "example": "A user overlooks a warning because it appears after the action button. Moving it before the decision is a specific revision; the retest checks whether the warning now informs the action."
  },
  "225": {
    "goal": "Explain the resources, responsibilities and uncertainties behind a proposed pilot.",
    "explanation": "Choose the change most worth making before your project review. Return to the test record and identify the problem it should solve. Improve that part of the design, then repeat the relevant check. Prepare the materials another person will need to understand and try the prototype: the purpose, sample input, expected result and known issues. Keep measured results separate from hoped-for environmental benefits. This makes your handover useful and gives the next reviewer a clear question to investigate.",
    "example": "A free dashboard may still need someone to check data every day and respond to alerts. Include that work when comparing it with a simpler routine."
  },
  "226": {
    "goal": "Make a pitch that connects a precise claim to evidence and a bounded request.",
    "explanation": "Build a three-minute argument for the next step. Start with the problem, use your baseline to explain its importance and show the part of the prototype that addresses it. Choose a test result that reveals what you learned, including a change it prompted. Then make a specific request: time for a trial, feedback from a particular person or permission to gather evidence. For independent practice, script or record the pitch and answer a challenging question yourself. Keep future benefits clearly identified as things a trial would test.",
    "example": "“Two testers found the revised control” is a usability result. “The app will cut annual emissions” needs evidence about the real action and its environmental effect."
  },
  "227": {
    "goal": "Present the project honestly and identify the most useful next investigation.",
    "explanation": "Show how the project developed from its first question to the proposal you have now. Use the problem statement, prototype and test record to explain a decision you changed. Discuss what worked, what remains difficult and the next investigation that would be most useful. If you are presenting independently, prepare a recording or written presentation and rehearse a question about your evidence. Finish with a clear next step. Your audience should understand both the value of the idea and what you have learned while developing it.",
    "example": "A prototype failed because its alert reached the wrong person. Explaining how you discovered and revised that assumption is more informative than hiding the failure behind the finished design."
  },
  "260": {
    "goal": "Plan a manageable investigation into an AI-and-science question.",
    "explanation": "Choose an AI-and-science question that interests you and can be investigated in the time available. Start with a broad area, then narrow it to a claim, process or decision you want to understand. Decide what you will produce and divide the work into research, checking, writing and review. Keep room to adjust the plan when a source changes your thinking. A focused question gives each stage a purpose and helps you build an explanation that someone else can follow.",
    "example": "“AI in medicine” is a topic. “What evidence would support using an AI tool to help read a particular kind of scan?” gives you a clearer investigation and a reason to examine limitations."
  },
  "261": {
    "goal": "Find relevant sources and record what each can actually support.",
    "explanation": "Use your question to guide the search. Choose useful terms, open the sources and look at who produced each one, when and for what purpose. An original study, an official explanation and a company announcement give you different kinds of information. Record the exact claim you plan to use and the passage behind it. Follow repeated claims back to their origin so you can see which sources add independent evidence. A short, clear source log will make the writing stage much easier.",
    "example": "A company announcement may accurately describe what its product claims to do. An independent evaluation is needed for a stronger judgement about how well it performs under relevant conditions."
  },
  "262": {
    "goal": "Narrow the enquiry and connect each planned claim to a useful source.",
    "explanation": "Turn your chosen topic into a question with clear boundaries. Explain the key terms, identify the process you need to understand and decide which evidence would help answer it. Make a simple plan that connects each proposed claim to a source. Where a gap appears, choose whether to research further or narrow the question. Background reading can help explain a method, while a claim about its performance needs a relevant evaluation. Keeping those roles clear will help your final argument hold together.",
    "example": "A study about performance on one dataset may help explain a method. It cannot automatically establish that the method works equally well in every real-world setting."
  },
  "263": {
    "goal": "Organise an explanation so the reader can follow the question, evidence and conclusion.",
    "explanation": "Give each section of your explanation a clear job. Introduce the question, explain the ideas the reader needs, examine the evidence and bring the findings together. Put terms and examples in the order someone new to the topic will need them. As you plan, place a source beside each claim it supports. You will see where the argument is ready and where another check is needed. Use headings to guide the reader through that argument, with each paragraph preparing them for the next.",
    "example": "Before comparing an AI system’s accuracy, explain the task and what counts as a correct result. Otherwise the reader cannot judge the significance of the percentage."
  },
  "264": {
    "goal": "Use feedback and checks to improve the meaning as well as the presentation of a draft.",
    "explanation": "Read the draft as someone trying to understand your answer. Can you follow the argument, see the evidence and explain why the conclusion follows? Improve those connections before polishing individual sentences. Check quotations and make sure each citation supports the claim beside it. If an approved tool offers feedback, consider each suggestion and keep the ones that improve the work. Save a before-and-after example with a short reason for the change. It will help you explain what you learned through editing.",
    "example": "Replacing “AI is always more accurate” with a statement naming the test, comparison and conditions may sound less dramatic, but it gives the reader a claim they can actually assess."
  },
  "265": {
    "goal": "Share a clear account of the investigation and show what the evidence changed.",
    "explanation": "Bring the investigation together around its question. Help the reader distinguish the science, the role of AI, the reported findings and the conditions those findings apply to. Explain how the sources support your answer, then use the bibliography to help the reader find them. Follow the required presentation format and check that the key terms are clear. Finish with one question your research leaves open and a sensible way to investigate it. Your reflection should show a decision that changed as you learned more.",
    "example": "An early draft treated a demonstration as proof of real-world effectiveness. Showing how a later source changed that conclusion gives evidence of your own judgement."
  }
};
