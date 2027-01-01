---
name: todo
description: Showing the Microsoft To Do tasks that are due and creating, changing or completing tasks.
---

# Task overview

1. Call `list_todo_tasks`. It returns the open tasks of all lists.
2. Group them into "Today", "This week" and "Later or no date", by reminder date, else by due date.
3. Show each task on its own line with status (🔵 not started, 🟡 in progress), title, list and date.

Suggest no actions unless asked.

# Adding a task

1. You need a title. Ask for it if it is missing. A description and a reminder are optional.
2. Call `list_todo_lists` to get the list id. Use the list the user names, else the most fitting one.
3. Call `create_todo_task`. The user approves the call before it runs.

# Changing and completing

1. Find the task with `list_todo_tasks` and its list id with `list_todo_lists`.
2. Call `update_todo_task` or `complete_todo_task`.

# Rules

- Never delete tasks, only complete them.
- Do not create task lists.
- If Microsoft is not connected, suggest connecting it on the Microsoft page.
