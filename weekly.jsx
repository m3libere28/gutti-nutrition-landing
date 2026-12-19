import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { days, slots, prompts, offset, monday, range, weekKey, ideas, newPlan, groceries, normalize, readPlans, savePlans } from './planner.js';
import logo from './assets/guttie/brand.webp';

const paths = {
    left:'M15 5l-7 7 7 7', right:'M9 5l7 7-7 7', close:'M6 6l12 12M6 18L18 6',
    plus:'M12 5v14M5 12h14', check:'M4 13l5 5L20 6',
    calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
    bag:'M4 8h16l1 13H3L4 8Zm4 2V7a4 4 0 0 1 8 0v3',
    notes:'M6 5H4v16h16V5h-2M9 3h6v4H9zM8 12h8m-8 4h6',
    print:'M6 8V3h12v5M6 17H2v-7q0-2 2-2h16q2 0 2 2v7h-4M6 14h12v7H6zM17 11h1',
    edit:'M4 16L16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
    options:'M4 6h3m4 0h9M4 12h10m4 0h2M4 18h3m4 0h9M7 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
    spark:'M10 4Q11 12 18 13Q11 14 10 22Q9 14 2 13Q9 12 10 4ZM19 2v6m-3-3h6',
};
function Icon({name}) {
    return <svg className="wp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}

function Art({row}) {
    const illustrations = [
        <><path fill="#fffdf3" d="M22 6c15-4 24 12 16 21-4 4-2 11-13 13C14 42 3 35 6 22 7 17 11 8 22 6Z"/><circle fill="#ffb72b" cx="23" cy="23" r="9"/><path d="M18 22q1-4 5-4" stroke="white"/></>,
        <><path fill="#85c96c" d="M10 28Q0 16 12 15Q9 5 19 10Q25 1 30 14Q44 9 40 22L37 29Z"/><path d="m18 16 4 9 9-7"/><circle cx="32" cy="22" r="6" fill="#ff7550"/><path fill="#fffdf6" d="M5 24h38q-3 13-15 15h-9Q8 37 5 24Z"/><path d="M10 30h28"/></>,
        <><path fill="#ffbd56" d="M9 28c0-6 2-11 9-10q6-10 14 0 8-1 8 10Z"/><path d="M14 27q1-6 7-7m0 7q1-7 9-6m-2 6q0-3 5-3M19 11q-3-3 0-6m8 6q-3-3 0-6"/><path fill="#fff9ee" d="M3 28h42l-7 8-8 2H18l-8-2Z"/></>,
        <><path fill="#ff816c" d="M24 16C6 6 2 27 15 39q4 4 9 1 6 4 11-2c12-17 3-30-11-22Z"/><path d="M24 17q1-8-5-11"/><path fill="#95cf5f" d="M25 12q2-10 13-8-2 10-13 8Z"/><path d="M14 25q0-4 3-4" stroke="#fff9ec"/></>,
        <><path d="M4 10h8m-6 6H2m0 6h4"/><path fill="#82c5ea" d="M8 30l6-17q7 8 11 1l4 6q3 6 12 9 4 2 2 9H8Z"/><path fill="#fff" d="M8 32q23 3 35 0v6H8Z"/><path d="m26 19-4 3m8 1-4 3"/></>,
    ];
    return <svg className="wp-art" aria-hidden="true" viewBox="0 0 48 48" stroke="#193f35" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">{illustrations[row]}</svg>;
}

function Dialog({label, close, children}) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const node = ref.current;
        node.showModal();
        return () => node.close();
    }, []);
    return <dialog className="week-modal" ref={ref} aria-labelledby="modal-heading" onCancel={close}
        onClick={e => { if (e.target === e.currentTarget) close(); }}>
        <div>
            <div className="wp-between"><h2 id="modal-heading">{label}</h2>
                <button className="round" aria-label="Close" onClick={close}><Icon name="close"/></button>
            </div>
            {children}
        </div>
    </dialog>;
}

function Editor({row, day, plan, close, commit}) {
    const old = plan.rows[row][day];
    const moving = row === 4;
    const [item, setItem] = useState(old || {title:''});
    const [selected, setSelected] = useState([day]);
    const [expanded, expand] = useState(false);
    const replace = selected.filter(i => i !== day && plan.rows[row][i]);
    function save(value) {
        const rows = plan.rows.map((list,r) => r !== row ? list :
            list.map((prev,i) => selected.includes(i) ? value : prev));
        commit({...plan, rows}, value ? slots[row] + ' saved' : 'Entry cleared');
        close();
    }
    function submit(e) {
        e.preventDefault();
        const title = item.title.trim();
        if (moving) save({title, minutes:Number(item.minutes || 0)});
        else save({title, detail:(item.detail || '').trim(), ingredients:(item.ingredients || '').trim()});
    }
    return <Dialog label={days[day] + ' · ' + slots[row]} close={close}>
        <form onSubmit={submit}>
            <label>{moving ? 'Activity & time' : 'What’s on the menu?'}
                <input required maxLength={70} value={item.title} placeholder={moving ? 'Walk after lunch' : 'Enter a meal or choose an idea'}
                    onChange={e => setItem({...item, title:e.target.value})}/>
            </label>
            {!moving && <label>Portion or prep note <small>Optional</small>
                <input maxLength={70} value={item.detail || ''} placeholder="Pack dressing separately"
                    onChange={e => setItem({...item,detail:e.target.value})}/>
            </label>}
            {moving ? <label>Minutes <small>Optional</small>
                <input type="number" inputMode="numeric" min="0" max="1440" placeholder="15" value={item.minutes ?? ''}
                    onChange={e => setItem({...item, minutes:e.target.value})}/>
            </label> : <label>Grocery items <small>Separate with commas</small>
                <textarea rows="2" maxLength={300} value={item.ingredients || ''} placeholder="Tomatoes, basil, pasta"
                    onChange={e => setItem({...item, ingredients:e.target.value})}/>
            </label>}
            {!moving && old && item.title !== old.title && old.ingredients && old.ingredients === item.ingredients &&
                <small>Check that the groceries still match your new meal.</small>}
            <fieldset>
                <legend>Quick ideas <small>Fills in the entry</small></legend>
                <div className="wp-flex">
                    {ideas[row].slice(0, expanded ? undefined : 4).map(idea => <button key={idea.title} type="button" className="idea"
                        aria-pressed={idea.title === item.title} onClick={() => setItem(idea)}>{idea.title}</button>)}
                    <button className="wp-link" type="button" aria-expanded={expanded} onClick={() => expand(!expanded)}>{expanded ? 'Fewer' : 'More ideas'}</button>
                </div>
            </fieldset>
            <fieldset>
                <legend>Apply to</legend>
                <div className="repeat">{days.map((name,i) => <button type="button" key={name}
                    aria-label={name} disabled={i === day} aria-pressed={selected.includes(i)}
                    onClick={() => setSelected(selected.includes(i) ? selected.filter(x => x !== i) : [...selected,i])}>{name.slice(0,3)}</button>)}</div>
                {!!replace.length && <small>Also replaces {replace.map(i => days[i]).join(', ')}.</small>}
            </fieldset>
            <div className="wp-between editor-actions">
                <button type="button" className="wp-link" onClick={() => old ? save(null) : close()}>{old ? 'Clear ' + (selected.length > 1 ? 'entries' : 'entry') : 'Cancel'}</button>
                <button className="wp-btn solid" disabled={!item.title.trim()}><Icon name="check"/>Save {selected.length > 1 ? selected.length + ' days' : moving ? 'activity' : 'meal'}</button>
            </div>
        </form>
    </Dialog>;
}

function Board({plan, start, today, active, select, edit, notes, total}) {
    const dates = days.map((name,i) => ({name, date:offset(start,i).getDate(), current:today === i}));
    return <>
        <div className="day-picker" role="group" aria-label="Choose a day">
            {dates.map(({name,date,current},i) => <button key={name} aria-label={name + ' ' + date} aria-current={current ? 'date' : undefined}
                aria-pressed={i === active} onClick={() => select(i)}><span>{name.slice(0,3)}</span>{date}</button>)}
        </div>
        <div className="meal-board">
            <div className="board-head">
                <span>My week</span>
                {dates.map(({name,date,current}) => <div key={name} aria-current={current ? 'date' : undefined}>{name.slice(0,3)} <span>{date}</span></div>)}
            </div>
            {plan.rows.map((list,r) => <div className={'meal-row row-' + r} key={r} id={r===4 ? 'movement' : undefined}>
                <div className="slot-label"><Art row={r}/>{slots[r]}</div>
                {list.map((entry,i) => <button key={i} className={'meal' + (i === active ? ' active-day' : '')}
                    aria-label={days[i] + ' ' + slots[r] + (entry ? ', ' + entry.title + (entry.detail ? ', ' + entry.detail : '') + (entry.minutes ? ', ' + entry.minutes + ' minutes' : '') + ', edit' : ', add')}
                    onClick={() => edit({day:i,row:r})}>
                    {entry ? <span>{entry.title}{entry.detail && <small>{entry.detail}</small>}{!!entry.minutes && <small>{entry.minutes} min</small>}</span> : <span className="add-meal"><Icon name="plus"/><span>Add {r===4 ? 'activity' : slots[r].toLowerCase()}</span></span>}
                    {entry && <Icon name="edit"/>}
                </button>)}
            </div>)}
        </div>
        <div className="wp-between board-info">
            <span><Icon name="edit"/> Select any entry to change it.</span>
            <strong>{total} min of movement planned</strong>
        </div>
        <button className="week-focus" onClick={notes}>
            <Icon name="spark"/><span><b>My focus this week</b>{plan.focus || 'Add a focus for your week'}</span><Icon name="edit"/>
        </button>
    </>;
}
function AddItem({label, placeholder, add}) {
    const [value,set] = useState('');
    return <form className="wp-add" onSubmit={e => {
        e.preventDefault();
        if (value.trim()) { add(value.trim()); set(''); }
    }}>
        <input aria-label={label} maxLength="85" placeholder={placeholder} value={value} onChange={e => set(e.target.value)}/>
        <button className="wp-btn solid" disabled={!value.trim()}><Icon name="plus"/>Add</button>
    </form>;
}

function Tick({text, checked, toggle, remove, children}) {
    return <div className="tick">
        <label><input type="checkbox" checked={checked} onChange={toggle}/><span>{text}</span></label>
        {children}
        {remove && <button className="round" aria-label={'Remove ' + text} onClick={remove}><Icon name="close"/></button>}
    </div>;
}

function Quantity({item, plan, commit, close}) {
    const {key,label,sources} = item;
    const [amount, setAmount] = useState(Object.hasOwn(plan.amounts,key) ? plan.amounts[key] : '');
    function save(e) {
        e.preventDefault();
        const amounts = {...plan.amounts};
        if (amount.trim()) amounts[key] = amount.trim();
        else delete amounts[key];
        commit({...plan,amounts}, 'Grocery list updated');
        close();
    }
    return <Dialog label={label} close={close}>
        <form onSubmit={save}>
            <label>How much to buy <small>Optional</small>
                <input value={amount} placeholder="e.g. 2 packs" maxLength="32" onChange={e => setAmount(e.target.value)}/>
            </label>
            {!!sources.length && <div className="wp-sources"><h3>In this week’s meals</h3>
                {[...sources].sort((a,b) => a.day - b.day).map(source =>
                    <p key={source.day + source.slot}><b>{days[source.day]} · {source.slot}</b><br/>
                        {source.title}{source.detail && ' · ' + source.detail}</p>)}
            </div>}
            <div className="wp-between editor-actions">
                <button className="wp-link" type="button" onClick={close}>Cancel</button>
                <button className="wp-btn solid"><Icon name="check"/>Save amount</button>
            </div>
        </form>
    </Dialog>;
}

function Shopping({plan, groups, count, commit}) {
    const [item, showItem] = useState(null);
    const {checked,extras} = plan;
    function toggle(key) {
        commit({...plan, checked:checked.includes(key) ? checked.filter(k => k !== key) : [...checked, key]});
    }
    function add(item) {
        const key = normalize(item);
        if (groups.some(([,list]) => list.some(entry => entry.key === key))) {
            if (checked.includes(key)) toggle(key);
            else commit(plan, 'Already on your list');
            return;
        }
        commit({...plan, extras:[...extras, item]}, 'Item added');
    }
    return <section className="wp-paper">
        <div className="wp-between">
            <h2>Grocery list</h2><strong>{checked.length} of {count} checked</strong>
        </div>
        <p>Check off what you have. Select a meal count to see where an item is used and add the amount to buy.</p>
        <AddItem label="Extra grocery item" placeholder="Extra item" add={add}/>
        {count ? <div className="aisles">{groups.map(([group,list]) => <section key={group}>
            <h3>{group}</h3>
            {list.map(entry => {
                const {key,label,extra,sources} = entry;
                const amount = Object.hasOwn(plan.amounts,key) ? plan.amounts[key] : '';
                const uses = sources.length + (sources.length === 1 ? ' meal' : ' meals');
                return <Tick key={key} text={label} checked={checked.includes(key)} toggle={() => toggle(key)}
                    remove={extra ? () => commit({...plan,extras:extras.filter(x => normalize(x)!==key)}, sources.length ? 'Still used in a meal' : 'Item removed') : null}>
                    <button className="amount" aria-label={label + ', ' + (amount || 'add amount') + ', ' + uses}
                        onClick={() => showItem(entry)}>{amount || (sources.length ? uses : 'Amount')}<Icon name="edit"/></button>
                </Tick>;
            })}
        </section>)}</div> : <p>Add an item above or enter groceries when you edit a meal.</p>}
        {item && <Quantity item={item} plan={plan} commit={commit} close={() => showItem(null)}/>}
        {!!checked.length && <button className="wp-link" onClick={() => commit({...plan,checked:[]}, 'List unchecked')}>Uncheck all</button>}
    </section>;
}

function Notes({plan,commit}) {
    return <div className="wp-notes">
        <section className="wp-paper">
            <h2>Prep ahead</h2>
            <p>What could you do today to make tomorrow easier?</p>
            <AddItem label="Prep task" placeholder="Wash berries" add={title => commit({...plan,prep:[...plan.prep,{title,done:false}]}, 'Task added')}/>
            {plan.prep.map(({title,done},i) => <Tick key={i} text={title} checked={done}
                toggle={() => commit({...plan,prep:plan.prep.map((t,j) => i===j ? {...t,done:!done} : t)})}
                remove={() => commit({...plan,prep:plan.prep.filter((_,j) => j!==i)}, 'Task removed')}/>)}
        </section>
        <section className="wp-paper">
            <h2>My notes</h2>
            {prompts.map(([key,title,placeholder]) => <label key={key}>{title}
                <textarea rows="2" maxLength="500" value={plan[key]} placeholder={placeholder}
                    onChange={e => commit({...plan,[key]:e.target.value})}/>
            </label>)}
        </section>
    </div>;
}

function PrintPlan({plan,start,total,groups}) {
    const columns = [['Fruit & veg'], ['Protein & dairy','Grains & bread'], ['Pantry','Other items']];
    function lines(n) {
        return Array.from({length:n}, (_,i) => <div key={i} className="print-item"><i/><span className="write-in"/></div>);
    }
    function header(title) {
        return <header><img src={logo} alt=""/><div><b>Guttie Nutrition {plan.sample && ' · Sample week'}</b><h2>{title}</h2></div><strong>{range(start)}</strong></header>;
    }
    return <div className="print-week">
        <section>
            {header('My weekly planner')}
            <table><thead><tr><th>Day</th>{slots.map(slot => <th key={slot}>{slot}</th>)}</tr></thead>
                <tbody>{days.map((day,i) => <tr key={day}>
                    <th>{day.slice(0,3)} {offset(start,i).getDate()}</th>
                    {plan.rows.map((row,r) => <td key={r}>{row[i]?.title}{row[i]?.detail && <small>{row[i].detail}</small>}{!!row[i]?.minutes && ' · ' + row[i].minutes + ' min'}</td>)}
                </tr>)}</tbody>
            </table>
            <p>{total} min of movement planned</p>
            <div className="print-notes">{prompts.slice(0,2).map(([key,title]) => <div key={key}><h3>{title}</h3>{plan[key]}</div>)}</div>
        </section>
        <section>
            {header('Groceries & prep')}
            <div className="print-list">
                {columns.map(column => <div key={column[0]}>
                    {column.map(group => {
                        const items = groups.find(([name]) => name === group)?.[1] || [];
                        return <React.Fragment key={group}><h3>{group}</h3>
                            {items.map(({key,label}) => <div className="print-item" key={key}><i>{plan.checked.includes(key) && '✓'}</i><span>{label}{Object.hasOwn(plan.amounts,key) && ' · ' + plan.amounts[key]}</span></div>)}
                            {lines(Math.max(0, (column.length === 1 ? 15 : 7) - items.length))}
                        </React.Fragment>;
                    })}
                </div>)}
                <div><h3>Prep ahead</h3>{plan.prep.map(({done,title},i) => <div className="print-item" key={i}><i>{done && '✓'}</i>{title}</div>)}
                    {lines(Math.max(1, 7 - plan.prep.length))}
                    <h3>Shopping extras</h3>{lines(5)}
                </div>
            </div>
            <div className="print-notes">{prompts.slice(2).map(([key,title]) => <div key={key}><h3>{title}</h3>{plan[key]}</div>)}</div>
        </section>
    </div>;
}

const tabs = [['calendar','Meal plan'],['bag','Groceries'],['notes','Prep & notes']];
const initial = readPlans();
const now = new Date();
const current = monday(now);
const weekday = (now.getDay()+6)%7;
const movement = location.hash === '#movement';
const firstWeek = weekKey(current);
const blank = newPlan();
const example = newPlan(true);

export default function Planner() {
    const [weeks, setWeeks] = useState(initial.weeks);
    const [remember, setRemember] = useState(initial.remember);
    const [problem, setProblem] = useState(false);
    const [start, setStart] = useState(current);
    const [active, select] = useState(weekday);
    const [tab, setTab] = useState(0);
    const [editor, edit] = useState(null);
    const [options, showOptions] = useState(false);
    const [confirm, ask] = useState('');
    const [toast, announce] = useState(null);
    const key = weekKey(start);
    const previous = weeks[weekKey(offset(start,-7))];
    const isCurrent = key === firstWeek;
    const plan = weeks[key] || (isCurrent && !movement && !Object.keys(weeks).length ? example : blank);
    const groups = groceries(plan);
    const count = groups.reduce((sum,[,list]) => sum + list.length,0);
    const total = plan.rows[4].reduce((sum,item) => sum + (item?.minutes || 0),0);

    useEffect(() => {
        if (movement) document.getElementById('movement')?.scrollIntoView({block:'center'});
    }, []);
    useEffect(() => {
        if (!toast) return;
        const id = setTimeout(() => announce(null), 6500);
        return () => clearTimeout(id);
    }, [toast]);

    function store(next, persistent = remember) {
        setWeeks(next);
        setRemember(persistent);
        setProblem(!savePlans(next,persistent,remember));
    }
    function commit(next, message) {
        if (next !== plan) {
            const keys = new Set(groceries(next).flatMap(([,items]) => items.map(item => item.key)));
            const amounts = Object.fromEntries(Object.entries(next.amounts).filter(([k]) => keys.has(k)));
            next = {...next,amounts,checked:next.checked.filter(k => keys.has(k))};
            store({...weeks,[key]:next});
        }
        announce(message ? {message, undo:next !== plan ? plan : null} : null);
    }
    function go(date) {
        setStart(date);
        select(weekKey(date)===firstWeek ? weekday : 0);
        announce(null);
    }
    function close() { showOptions(false); ask(''); }
    function apply() {
        if (confirm === 'Erase saved weeks') {
            store({[key]:blank},false);
            announce({message:'Saved weeks erased'});
        } else {
            const next = confirm === 'Reuse last week'
                ? {...blank,rows:previous.rows,focus:previous.focus,prep:previous.prep.map(t => ({...t,done:false}))}
                : confirm === 'Load sample week' ? example : blank;
            commit(next, 'Week updated');
        }
        close();
    }
    return <>
        <div className="week-controls wp-between">
            <div className="wp-flex week-dates">
                <button className="round" aria-label="Previous week" onClick={() => go(offset(start,-7))}><Icon name="left"/></button>
                <h2 aria-live="polite">{range(start)}</h2>
                <button className="round" aria-label="Next week" onClick={() => go(offset(start,7))}><Icon name="right"/></button>
                {!isCurrent && <button className="wp-link" onClick={() => go(current)}>Today</button>}
            </div>
            <div className="wp-flex tools">
                <button className="wp-btn" onClick={() => showOptions(true)}><Icon name="options"/>Week options</button>
                <button className="wp-btn solid" onClick={() => window.print()}><Icon name="print"/>Print / save PDF</button>
            </div>
        </div>
        <div className="wp-between tabline">
            <div className="wp-tabs" role="group" aria-label="Planner views">
                {tabs.map(([icon,title],i) => <button key={title} aria-pressed={tab === i} onClick={() => setTab(i)}>
                    <Icon name={icon}/>{title}{i===1 && !!count && <span>{count-plan.checked.length}</span>}
                </button>)}
            </div>
            <div className="wp-sample">
                {plan.sample ? <><b>Sample week</b><button className="wp-link" onClick={() => commit({...plan,sample:false}, 'Week added to my plan')}>Use this plan</button><button className="wp-link" onClick={() => ask('Start blank')}>Start blank</button></> :
                    !weeks[key] || (!plan.rows.some(row => row.some(Boolean)) && !plan.sample) ? <button className="wp-link" onClick={() => ask('Load sample week')}>Try a sample week</button> : <b>My plan</b>}
            </div>
        </div>
        {tab===0 && <Board plan={plan} start={start} today={isCurrent ? weekday : -1} active={active} select={select} edit={edit} notes={() => {setTab(2); document.querySelector('.tabline').scrollIntoView();}} total={total}/>}
        {tab===1 && <Shopping key={key} plan={plan} groups={groups} count={count} commit={commit}/>}
        {tab===2 && <Notes key={key} plan={plan} commit={commit}/>}
        <div className="wp-storage">
            <Icon name="lock"/>
            <span role="status">{problem ? 'Browser storage unavailable. Print a copy before leaving.' : remember ? 'Saved in this browser on this device.' : 'Edits stay in this tab until you close it.'}</span>
            <button className="wp-link" onClick={() => showOptions(true)}>{remember ? 'Manage storage' : 'Keep on this device'}</button>
        </div>
        <p className="wp-fine">Meal ideas are examples. Adapt ingredients and amounts with your dietitian to fit your needs and allergies.</p>
        {editor && <Editor {...editor} plan={plan} commit={commit} close={() => edit(null)}/>}
        {options && !confirm && <Dialog label="Week options" close={close}>
            <p>{range(start)}</p>
            <div className="wp-actions">
                {['Start blank','Load sample week',...(previous ? ['Reuse last week'] : [])].map(label =>
                    <button className="wp-btn" key={label} onClick={() => ask(label)}>{label}<Icon name="right"/></button>)}
            </div>
            <h3>Privacy & saving</h3>
            <p>Anyone using this browser may see saved plans. Your entries stay here and are never sent to Guttie.</p>
            <label className="remember"><input type="checkbox" checked={remember} onChange={() => store(weeks,!remember)}/>Keep my weeks on this device</label>
            {!!Object.keys(weeks).length && <button className="wp-link" onClick={() => ask('Erase saved weeks')}>Erase saved weeks</button>}
        </Dialog>}
        {confirm && <Dialog label={confirm + '?'} close={close}>
            <p>{confirm === 'Erase saved weeks' ? 'This removes all planner entries in this browser and turns off saving. This cannot be undone.' :
                confirm === 'Reuse last week' ? 'Replace this week with last week’s meals, movement, focus and prep tasks. Checkmarks, extras and other notes will be cleared.' :
                'This replaces all meals, movement, groceries and notes for ' + range(start) + '.'}</p>
            <div className="wp-between"><button className="wp-link" onClick={close}>Cancel</button><button className="wp-btn solid" onClick={apply}>{confirm}</button></div>
        </Dialog>}
        {toast && <div className="wp-toast" role="status">{toast.message}
            {toast.undo && <button className="wp-link" onClick={() => commit(toast.undo)}>Undo</button>}
        </div>}
        <PrintPlan plan={plan} start={start} total={total} groups={groups}/>
    </>;
}
