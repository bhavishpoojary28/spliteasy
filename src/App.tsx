import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  loadWorkspace, maxMembers, maxTotal, memberError, money, parseAmount,
  removalError, saveWorkspace, settle, splitShares, summarize,
} from "./expenses";
import "./App.css";

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { id: "group", label: "My Group", icon: "◎" },
  { id: "expenses", label: "Expenses", icon: "≡" },
];

function Avatar({ name, index }: { name: string; index: number }) {
  return <span className={`avatar avatar-${index % 4}`} aria-hidden="true">{Array.from(name)[0]?.toUpperCase()}</span>;
}

function App() {
  const [workspace, setWorkspace] = useState(() => {
    try {
      return loadWorkspace(window.localStorage);
    } catch {
      return loadWorkspace({ getItem: () => null });
    }
  });
  const { members, expenses } = workspace;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(members[0]);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [groupMessage, setGroupMessage] = useState("");
  const [expenseMessage, setExpenseMessage] = useState("");
  const [storageMessage, setStorageMessage] = useState("");
  const [activeMenu, setActiveMenu] = useState(() => window.location.hash.slice(1) || "dashboard");

  useEffect(() => {
    const updateNavigation = () => setActiveMenu(window.location.hash.slice(1) || "dashboard");
    window.addEventListener("hashchange", updateNavigation);
    return () => window.removeEventListener("hashchange", updateNavigation);
  }, []);

  useEffect(() => {
    try {
      saveWorkspace(window.localStorage, workspace);
    } catch {
      // This dashboard remains usable when storage is unavailable.
    }
  }, [workspace]);

  function updateWorkspace(next: typeof workspace) {
    setWorkspace(next);
    try {
      saveWorkspace(window.localStorage, next);
      setStorageMessage("");
    } catch {
      setStorageMessage("Browser storage is unavailable. Changes may be lost when you leave this page.");
    }
  }

  const participants = members.filter(member => !excluded.includes(member));
  const amountPaise = parseAmount(amount);
  const preview = splitShares(amountPaise, participants);
  const { total, average, balances } = summarize(workspace);
  const payments = settle(balances);

  function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = memberError(members, name);
    setGroupMessage(error);
    if (error) return;
    updateWorkspace({ ...workspace, members: [...members, name.trim()] });
    setName("");
  }

  function removeMember(member: string) {
    const error = removalError(workspace, member);
    setGroupMessage(error);
    if (error) return;
    const remaining = members.filter(item => item !== member);
    updateWorkspace({ ...workspace, members: remaining });
    setExcluded(excluded.filter(item => item !== member));
    if (member === paidBy) setPaidBy(remaining[0]);
  }

  function addExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let error = "";
    if (!description.trim() || description.trim().length > 120) error = "Enter a description of 1–120 characters.";
    else if (!amountPaise) error = "Enter a positive amount with up to two decimal places, such as 250.50.";
    else if (amountPaise > maxTotal - total) error = `Group spending cannot exceed ${money(maxTotal)}.`;
    else if (!members.includes(paidBy)) error = "Choose a group member as the payer.";
    else if (!participants.length) error = "Select at least one member under Split Between.";
    setExpenseMessage(error);
    if (error) return;

    updateWorkspace({
      ...workspace,
      expenses: [...expenses, {
        id: crypto.randomUUID(),
        description: description.trim(),
        amountPaise,
        paidBy,
        participants,
      }],
    });
    setDescription("");
    setAmount("");
    setExcluded([]);
  }

  const statistics = [
    { label: "Total Spent", value: money(total), detail: "All group expenses", icon: "₹", tone: "violet" },
    { label: "Average Share", value: money(average), detail: "Total divided by group size", icon: "÷", tone: "blue" },
    { label: "Total Expenses", value: expenses.length, detail: "Recorded transactions", icon: "≡", tone: "orange" },
    { label: "Group Members", value: members.length, detail: "People in your group", icon: "◎", tone: "green" },
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <a className="brand" href="#dashboard"><span className="brand-icon">S</span> SplitEasy</a>
        <nav aria-label="Workspace">
          {navigation.map(({ id, label, icon }) => (
            <a key={id} href={`#${id}`} className={`nav-item ${activeMenu === id ? "active" : ""}`}
              aria-current={activeMenu === id ? "location" : undefined}>
              <span aria-hidden="true">{icon}</span>{label}
            </a>
          ))}
        </nav>
        <div className="sidebar-account">
          <span className="account-avatar" aria-hidden="true">S</span>
          <div><strong>Personal workspace</strong><small>Saved on this device</small></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar" id="dashboard">
          <h1>Dashboard</h1><span className="project-label">Week 1 Project</span>
        </header>
        <section className="welcome">
          <div><h2>Good times. Shared bills.</h2><p>Track expenses, split costs and settle up with your group.</p></div>
          <span className="welcome-icon" aria-hidden="true">⇄</span>
        </section>
        {storageMessage && <p className="message" role="alert">{storageMessage}</p>}

        <section className="stats" aria-label="Spending statistics">
          {statistics.map(({ label, value, detail, icon, tone }) => (
            <article className="stat-card" key={label}>
              <div className="stat-top"><h2>{label}</h2><span className={`stat-icon ${tone}`} aria-hidden="true">{icon}</span></div>
              <strong className="stat-value">{value}</strong><small>{detail}</small>
            </article>
          ))}
        </section>

        <div className="content-grid">
          <section className="panel" id="group">
            <div className="panel-heading">
              <div><h2>Your Group</h2><p>Manage the people sharing expenses.</p></div>
              <span className="count">{members.length}/{maxMembers} members</span>
            </div>
            <ul className="rows">
              {members.map((member, index) => (
                <li className="person-row" key={member}>
                  <Avatar name={member} index={index} />
                  <strong className="person-name">{member}</strong>
                  <button type="button" className="danger" aria-label={`Remove ${member}`}
                    onClick={() => removeMember(member)}>Remove</button>
                </li>
              ))}
            </ul>
            <form className="add-member" onSubmit={addMember}>
              <label htmlFor="member-name">New member</label>
              <div className="member-fields">
                <input id="member-name" value={name} maxLength={30} placeholder="Enter a name"
                  onChange={event => { setName(event.target.value); setGroupMessage(""); }} />
                <button className="primary" type="submit">Add member</button>
              </div>
            </form>
            {groupMessage && <p className="message" role="alert">{groupMessage}</p>}
          </section>

          <section className="panel" id="expenses">
            <div className="panel-heading"><div><h2>Add Expense</h2><p>Record who paid and who shared the cost.</p></div></div>
            <form className="expense-form" onSubmit={addExpense}>
              <label className="field">Expense description
                <input value={description} maxLength={120} placeholder="e.g. Dinner"
                  onChange={event => setDescription(event.target.value)} />
              </label>
              <div className="expense-fields">
                <label className="field">Amount (₹)
                  <input value={amount} inputMode="decimal" placeholder="0.00" maxLength={20}
                    onChange={event => setAmount(event.target.value)} />
                </label>
                <label className="field">Who paid?
                  <select value={paidBy} onChange={event => setPaidBy(event.target.value)}>
                    {members.map(member => <option key={member}>{member}</option>)}
                  </select>
                </label>
              </div>
              <fieldset className="split">
                <legend>Split Between</legend>
                <div className="split-actions">
                  <button type="button" onClick={() => setExcluded([])}>Select All</button>
                  <button type="button" onClick={() => setExcluded([...members])}>Deselect All</button>
                </div>
                <div className="participants">
                  {members.map(member => (
                    <label className="participant" key={member}>
                      <input type="checkbox" checked={!excluded.includes(member)} onChange={event =>
                        setExcluded(event.target.checked ? excluded.filter(item => item !== member) : [...excluded, member])} />
                      <span>{member}</span>
                    </label>
                  ))}
                </div>
                <div className="preview" aria-live="polite">
                  {!participants.length ? <p>Select at least one member.</p> : !amountPaise
                    ? <p>Enter an amount to preview each share.</p>
                    : <ul>{preview.map(({ name, paise }) => <li key={name}><span>{name}</span><strong>{money(paise)}</strong></li>)}</ul>}
                </div>
              </fieldset>
              {expenseMessage && <p className="message" role="alert">{expenseMessage}</p>}
              <button className="primary" type="submit">Add Expense</button>
            </form>
          </section>
        </div>

        <section className="panel history">
          <div className="panel-heading">
            <div><h2>Recent Expenses</h2><p>Your group’s spending history.</p></div>
            <span className="count">{expenses.length} {expenses.length === 1 ? "expense" : "expenses"}</span>
          </div>
          {expenses.length ? (
            <ul className="rows">
              {[...expenses].reverse().map(expense => (
                <li className="expense-row" key={expense.id}>
                  <div><strong>{expense.description}</strong><small>Paid by {expense.paidBy} · Split between {expense.participants.join(", ")}</small></div>
                  <strong className="row-money">{money(expense.amountPaise)}</strong>
                  <button type="button" className="danger" aria-label={`Delete ${expense.description}`}
                    onClick={() => { updateWorkspace({ ...workspace, expenses: expenses.filter(item => item.id !== expense.id) }); setGroupMessage(""); }}>Delete</button>
                </li>
              ))}
            </ul>
          ) : <div className="empty-state"><strong>No expenses yet</strong><p>Add your first expense to see it here.</p></div>}
        </section>

        <section className="panel">
          <div className="panel-heading"><div><h2>Balance Overview</h2><p>See who owes and who gets money back.</p></div></div>
          <ul className="rows">
            {balances.map(({ name, paid, share, net }, index) => (
              <li className="person-row" key={name}>
                <Avatar name={name} index={index} />
                <div className="person-name"><strong>{name}</strong><small>Paid {money(paid)} · Share {money(share)}</small></div>
                <div className="balance-result">
                  <strong className={net > 0 ? "positive" : net < 0 ? "negative" : ""}>{money(Math.abs(net))}</strong>
                  <small>{net > 0 ? "Gets back" : net < 0 ? "Owes" : "Settled"}</small>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-heading"><div><h2>Smart Settlement</h2><p>Suggested payments based on current balances.</p></div></div>
          {payments.length ? <ul className="rows">
            {payments.map(({ from, to, paise }) => (
              <li className="payment-row" key={JSON.stringify([from, to])}>
                <div><strong>{from}</strong> pays <strong>{to}</strong></div>
                <strong className="row-money">{money(paise)}</strong>
              </li>
            ))}
          </ul> : <div className="empty-state settled"><strong>All Settled</strong><p>No payments are required.</p></div>}
        </section>

        <footer>SplitEasy · CodGen MERN Full Stack Virtual Internship</footer>
      </main>
    </div>
  );
}

export default App;
