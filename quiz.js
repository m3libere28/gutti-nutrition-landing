// A reading recommendation based on preferences. Answers live only in this page.
const paths = {
    movement: ['Movement and daily routines', 'movement', 'mom-burnout'],
    digestion: ['Bloating and digestion', 'bloating', 'sibo'],
    family: ['Meals with children', 'pediatric', 'mom-burnout'],
    pregnancy: ['Pregnancy and postpartum', 'fertility', 'fourth-trimester'],
};
const guides = {
    movement: ['Where does movement fit in your week?', 'planner', 'guidelines'],
    bloating: ['Why do I feel bloated after eating?', 'meal-patterns', 'help'],
    sibo: ['What can a SIBO test tell you?', 'diagnosis', 'treatment'],
    pediatric: ['When a child says “no” to dinner', 'food-bridge', 'turn-the-table'],
    'mom-burnout': ['When the afternoon slump keeps coming back', 'steps', 'help'],
    fertility: ['Fertility and the gut microbiome', 'estrobolome', 'steps-to-prep'],
    'fourth-trimester': ['Eating in the fourth trimester', 'meals', 'supplements'],
};
const prompts = {
    movement: ['Where could a short walk fit into my week?', 'What kinds of movement would work with my current routine?'],
    bloating: ['What did I notice after my last few meals?', 'Which changes in my symptoms should I bring up at a visit?'],
    sibo: ['What does a breath test measure?', 'How would the test result change the next step?'],
    pediatric: ['Which new food looks or feels like one my child already likes?', 'When would extra support at mealtimes help my child?'],
    'mom-burnout': ['What tends to happen just before my energy dips?', 'Which patterns in my tiredness would be useful to track?'],
    fertility: ['What do we actually know about gut bacteria and fertility?', 'Which supplement labels should I bring to a preconception visit?'],
    'fourth-trimester': ['What meal could someone help me prepare this week?', 'What should I ask about my prenatal vitamin after birth?'],
};
function showArt(slug) {
    for (const image of document.querySelectorAll('[data-guide]')) image.hidden = image.dataset.guide !== slug;
}
const answers = [];
const form = document.querySelector('#questions');
const intro = document.querySelector('#intro');
const results = document.querySelector('#results');
const next = document.querySelector('#next-btn');
const start = document.querySelector('#start');
const progress = form.querySelector('progress');
const count = progress.max;
let step = 0;

function showQuestion() {
    const path = paths[answers[0]];
    const [title, choices] = [
        ['Which topic is on your mind?', Object.keys(paths).map(key => [key,paths[key][0]])],
        ['Which question sounds most like yours?', path?.slice(1).map(key => [key,guides[key][0]])],
        ['What would help most?', [['practical','An everyday example'],['clinical','A question for a health professional']]],
        ['How much do you want to read?', [['short','One useful section'],['long','The full guide']]],
        ['What would you like to take away?', [['note','Something to jot down'],['talk','Something to discuss with Emily']]],
    ][step];
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = `${step + 1} of ${count} · ${title}`;
    legend.tabIndex = -1;
    group.append(legend);
    for (const [value, text] of choices) {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'choice';
        input.value = value;
        input.checked = answers[step] === value;
        input.required = true;
        label.append(input, text);
        group.append(label);
    }
    document.querySelector('#question').replaceChildren(group);
    next.textContent = step === count - 1 ? 'See my guide →' : 'Next question →';
    progress.value = step;
    legend.focus();
}

start.hidden = false;
start.onclick = () => {
    intro.hidden = true;
    form.hidden = false;
    showQuestion();
};
document.querySelector('#back').onclick = () => {
    if (step > 0) {
        step--;
        showQuestion();
    } else {
        intro.hidden = false;
        form.hidden = true;
        start.focus();
    }
};
form.onsubmit = event => {
    event.preventDefault();
    const choice = new FormData(form).get('choice');
    if (choice !== answers[step]) answers.length = step;
    answers[step] = choice;
    if (++step < count) return showQuestion();
    const [,slug,focus,length,goal] = answers;
    const [title,example,clinical] = guides[slug];
    const anchor = focus === 'clinical' ? clinical : example;
    const link = document.querySelector('#pick');
    link.href = 'blog-' + slug + '.html' + (length === 'short' ? '#' + anchor : '');
    link.textContent = length === 'short' ? 'Read the section →' : 'Read the guide →';
    const heading = document.querySelector('#res-title');
    heading.textContent = title;
    const prompt = prompts[slug][focus === 'clinical' ? 1 : 0];
    const cue = goal === 'note' ? 'Jot this down as you read.' : 'Here’s a question to take to Emily.';
    document.querySelector('#res-desc').textContent = cue + ' “' + prompt + '”';
    showArt(slug);
    form.hidden = true;
    results.hidden = false;
    heading.focus();
};
document.querySelector('#restart').onclick = () => {
    showArt('pediatric');
    answers.length = 0;
    step = 0;
    results.hidden = true;
    start.click();
};
