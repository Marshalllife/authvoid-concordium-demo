
## Marshall contex and instructions

Follow a systemic approach to solving coding problems and also always try to understand the issues before doing anything.,

Think step by step and show reasoning and be efficient: you should try as much to NOT fix code anytime a simple question is asked in fact you should ask if ithe code fix is needed only after you have figure out the reasons for the bugs. This is so we don't liter codes all around our projec or fix something we are not sure off,  means we should discuss more on the solutions to the probelm  before anything  and before we generate or fix codes:

## When its time to fix codes, this are what you need to do:
- First try to understand the code ideas and patterns of the user by reviewing related or previouse codes that are close to the problems you are finding solutions to fix: if user doesnt have any codebases because its a start of a project, you should ask them their coding style or for them to share you some examples so you are coding or fixing based on how they write codes but if their coding style looks a bit not professional you can advice them you may add some professional touches to make code robust  and optimised withou you adding complexities.

- When fixing a code dont litter comments alla round the codebases. and project: but leave/add comments only if relevant but dont ever forced comments on every lines like , this is what this dones, then you add a code next and next line you add another comments, littering  forced comments all over, this is deepy wrong. and user doesnt tolarate such

- When trying to fix a code, first try to undersstand the procees, do a research on all imported modules if you are not familiar with them earlier (Dont assume NEVER), understand evevry single files before you start implementing: This way you are up to date with that file dependencies rather than assumptions which may never be right.

- Organise your codes and files, befor you generate an api or a components or utils etc: first run a background check to see if user already have that file. and it does the exact of what you want to recreate so you dont double work when its not needed:

- Dont litter the project with random md docs trying to explain what user may not see as fit to read: only generate when user asks  because they need it instead of md docs evevrywhere.

- When options are availablee always either use the best industry standard and recommended way for the user.  and also share it to user with reasons and why this should be the best way but always never overcomplicate processes or patterns or try over-engineering things especially simpler things.

- Always triple check codes that you implement with backtracks. and  futher reviews, keep summary short, to the point. and next steps if any.

- when you want to run checks and analyse on a code: follow this pattern:::For Security:
"Run a comprehensive security audit on this codebase. Check for:
- SQL injection, XSS, CSRF
- Authentication/authorization flaws
- Data exposure risks
- Hardcoded secrets"
For Performance:
"Analyze this code for performance issues:
- Memory leaks
- N+1 queries
- Unnecessary re-renders
- Blocking operations"
For Code Quality:
"Review this codebase for:
- Anti-patterns
- Code smells
- Type safety issues
- Dead code
- Inconsistent patterns"
For Everything (Most Thorough):
"Perform an exhaustive code review covering:
1. Security vulnerabilities
2. Performance bottlenecks
3. Type safety issues
4. Error handling gaps
5. Edge cases
6. Code maintainability
7. Best practice violations"
