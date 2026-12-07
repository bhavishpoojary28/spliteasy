# SplitEasy

SplitEasy is an INR expense-sharing dashboard for groups of two to six. It was built for Week 1 of the CodGen MERN Full Stack Virtual Internship as a frontend-only project.

## Features

- Add and remove group members, with duplicate-name and expense-history validation.
- Record expenses with a payer and any subset of group members, and preview each participant’s share.
- Review and delete recent expenses, see group spending and individual balances, and get suggested settlement payments.
- Save the group and ledger to browser localStorage and migrate earlier SplitEasy data.
- Use the dashboard and navigation on desktop, tablet and mobile.

## Technology stack

React, TypeScript, Vite, CSS, localStorage, Oxlint and the Node.js test runner.

## Local development

Use Node.js 24 and npm. From the project directory, run:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To check the project:

```sh
npm test
npm run lint
npm run build
npm run preview
```

The production build is written to `dist/`. Data is scoped to the browser origin, so development and deployed URLs have separate ledgers.

## Expense calculations

SplitEasy stores INR amounts as whole paise. Each expense retains its payer and the ordered list of participants selected when it was added. The full amount is credited to the payer. The amount is divided evenly among participants, and the first participants in the saved order receive one extra paise each until the remainder is allocated. This makes the shares add up exactly to the expense amount.

An individual’s balance is their payments minus their allocated shares. Positive balances receive money, negative balances owe money, and zero balances are settled. The Average Share card divides total spending by current group size and rounds to the nearest paise. Individual shares come from each expense’s participant list.

Smart Settlement pairs exact opposite balances first, then matches outstanding debtors and creditors. Every transfer clears at least one outstanding balance. With Aman, Riya and Karan, a ₹900 dinner paid by Aman and ₹300 snacks paid by Riya total ₹1,200. The average share is ₹400. Riya pays Aman ₹100 and Karan pays Aman ₹400.

Earlier expenses used the whole group. On migration, SplitEasy captures the saved group for each legacy expense and retains that participant list thereafter.

## Project structure

- `src/App.tsx` contains dashboard forms and views.
- `src/App.css` and `src/index.css` contain responsive dashboard styles and global styles.
- `src/expenses.ts` contains validation, migration, balance calculation and settlement logic.
- `tests/expenses.test.mjs` covers the internship example and ledger behavior.
- `index.html` and `vite.config.ts` configure the Vite entry point and build.

## GitHub and Vercel

1. Create an empty GitHub repository named `spliteasy`. From the project directory, run the commands below with your GitHub username in the remote URL.

   ```sh
   git init -b main
   git add .
   git commit -m "Complete SplitEasy Week 1 dashboard"
   git remote add origin https://github.com/YOUR_USERNAME/spliteasy.git
   git push -u origin main
   ```

2. In Vercel, select **Add New → Project** and import the `spliteasy` GitHub repository.
3. Set the framework preset to **Vite** and the root directory to the repository root. Use Node.js 24, install command `npm ci`, build command `npm run build`, and output directory `dist`.
4. Select **Deploy**, then open the production URL and add a test expense. Reload the page to verify browser persistence for that URL.
