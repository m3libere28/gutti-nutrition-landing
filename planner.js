export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const slots = ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Movement'];
export const prompts = [
    ['focus', 'My focus this week', 'What would make this week easier?'],
    ['visit', 'From my dietitian', 'Jot down portions, swaps or reminders from your visit.'],
    ['wins', 'What worked for me?', 'A meal you enjoyed, a routine that felt good…'],
    ['questions', 'For my next visit', 'What would you like to ask or try next?'],
];

// Work in local calendar dates, including weeks with a daylight saving transition.
export function offset(date, n) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);
}
export function monday(date) {
    return offset(date, -(date.getDay() + 6) % 7);
}
export function weekKey(date) {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}
export function range(date) {
    const end = offset(date, 6);
    const year = date.getFullYear() !== end.getFullYear();
    const month = d => d.toLocaleString('en-US', {month:'short'});
    return month(date) + ' ' + date.getDate() + (year ? ', ' + date.getFullYear() : '') + ' – ' +
        (month(date) === month(end) ? '' : month(end) + ' ') + end.getDate() + ', ' + end.getFullYear();
}

const breakfasts = [
    ['Berry overnight oats', 'Oats, Milk, Blueberries, Chia seeds'],
    ['Avocado & egg toast', 'Bread, Avocados, Eggs'],
    ['Yogurt & granola bowl', 'Yogurt, Granola, Blueberries'],
    ['Banana almond oats', 'Bananas, Almond butter, Oats, Milk'],
    ['Spinach egg tacos', 'Spinach, Eggs, Tortillas, Salsa'],
    ['Banana pancakes', 'Bananas, Eggs, Oats, Milk'],
];
const mains = [
    ['Lemon chicken bowl', 'Chicken, Lemons, Rice, Spinach, Olive oil'],
    ['Hummus veggie wrap', 'Hummus, Tortillas, Cucumbers, Peppers, Spinach'],
    ['Salmon rice bowl', 'Salmon, Rice, Avocados, Cucumbers, Soy sauce'],
    ['Pesto pasta salad', 'Pasta, Pesto, Tomatoes, Chickpeas'],
    ['Black bean tacos', 'Black beans, Tortillas, Avocados, Salsa'],
    ['Chicken pesto wrap', 'Chicken, Pesto, Tortillas, Tomatoes, Spinach'],
    ['Chickpea salad', 'Chickpeas, Tomatoes, Cucumbers, Lemons, Olive oil'],
    ['Salmon & broccoli', 'Salmon, Broccoli, Lemons, Rice, Olive oil'],
    ['Tofu stir-fry', 'Tofu, Peppers, Broccoli, Soy sauce, Rice'],
    ['Tomato basil pasta', 'Pasta, Tomatoes, Basil, Olive oil, Parmesan'],
    ['Chicken fajitas', 'Chicken, Tortillas, Peppers, Onions, Salsa'],
    ['Pesto flatbread', 'Flatbread, Pesto, Tomatoes, Parmesan'],
    ['Veggie fried rice', 'Rice, Eggs, Broccoli, Peppers, Soy sauce'],
    ['Lemon herb chicken', 'Chicken, Lemons, Basil, Potatoes, Olive oil'],
];
const snacks = [
    ['Apple & almond butter', 'Apples, Almond butter'],
    ['Carrots & hummus', 'Carrots, Hummus'],
    ['Berries & yogurt', 'Blueberries, Yogurt'],
    ['Banana & almonds', 'Bananas, Almonds'],
    ['Cucumber & hummus', 'Cucumbers, Hummus'],
    ['Apple & cheddar', 'Apples, Cheddar'],
];
const activities = [['Morning walk',15], ['Yoga',20], ['Dance break',10], ['Bike ride',30], ['Swim',25], ['Stretch',5]];
export const ideas = [breakfasts, mains, mains, snacks, activities].map((group, row) =>
    group.map(([title, detail]) => row === 4 ? {title, minutes: detail} : {title, ingredients: detail}));

export function newPlan(sample = false) {
    const choices = [[0,1,2,3,0,4,5], [0,1,2,3,4,5,6], [7,8,9,10,11,12,13], [0,1,2,3,4,5,2], [0,1,null,2,0,3,null]];
    return {
        sample,
        rows: choices.map((list, r) => list.map(i => sample && i != null ? ideas[r][i] : null)),
        focus: sample ? 'Pack lunch the night before my busiest days.' : '',
        visit: '', wins: '', questions: '', extras: [], checked: [], amounts: {},
        prep: sample ? ['Set out jars for overnight oats', 'Chop peppers for stir-fry and fajitas', 'Pack carrots and hummus for Tuesday'].map(title => ({title, done:false})) : [],
    };
}

const aisles = {
    'Fruit & veg': 'Apples, Avocados, Bananas, Basil, Blueberries, Broccoli, Carrots, Cucumbers, Lemons, Onions, Peppers, Potatoes, Spinach, Tomatoes',
    'Protein & dairy': 'Cheddar, Chicken, Eggs, Milk, Parmesan, Salmon, Tofu, Yogurt, Hummus',
    'Grains & bread': 'Bread, Flatbread, Granola, Oats, Pasta, Rice, Tortillas',
    'Pantry': 'Almond butter, Almonds, Black beans, Chia seeds, Chickpeas, Olive oil, Pesto, Salsa, Soy sauce',
    'Other items': '',
};
export const normalize = item => item.trim().toLowerCase();
const groups = new Map(Object.entries(aisles).flatMap(([group, list]) =>
    list.split(', ').map(name => [normalize(name), group])));

export function groceries(plan) {
    const items = new Map();
    function add(label, source) {
        const key = normalize(label);
        if (!key) return;
        const entry = items.get(key) || {key, label:label.trim(), group:groups.get(key) || 'Other items', sources:[]};
        if (source) entry.sources.push(source);
        else entry.extra = true;
        items.set(key, entry);
    }
    plan.rows.slice(0,4).forEach((list,r) => list.forEach((meal,i) => {
        if (!meal) return;
        const seen = new Set();
        for (const label of meal.ingredients.split(',')) {
            if (seen.has(normalize(label))) continue;
            seen.add(normalize(label));
            add(label, {day:i, slot:slots[r], title:meal.title, detail:meal.detail});
        }
    }));
    plan.extras.forEach(item => add(item));
    return Object.keys(aisles).map(group => [group, [...items.values()].filter(item => item.group === group)
        .sort((a,b) => a.key.localeCompare(b.key))]).filter(([, list]) => list.length);
}

const storageKey = 'guttie.weekly.v1';
export function readPlans() {
    for (const store of ['localStorage', 'sessionStorage']) {
        try {
            const saved = JSON.parse(window[store].getItem(storageKey));
            if (saved && typeof saved === 'object') return {weeks:saved, remember:store === 'localStorage'};
        } catch { /* Continue in memory when browser storage is restricted. */ }
    }
    return {weeks:{}, remember:false};
}
export function savePlans(weeks, remember, wasRemembered) {
    try {
        const selected = remember ? 'localStorage' : 'sessionStorage';
        window[selected].setItem(storageKey, JSON.stringify(weeks));
        if (remember !== wasRemembered) window[remember ? 'sessionStorage' : 'localStorage'].removeItem(storageKey);
        return true;
    } catch { return false; }
}
