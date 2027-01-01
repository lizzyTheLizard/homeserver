---
name: calendar
description: Showing calendar overviews, viewing event details and adding events to the calendar.
---

# Calendar overview

1. Call `list_calendar_events`. Without a date range it returns the next 7 days. For "today", "this week" or "next month" pass the matching start and end.
2. Group the events by day.
3. Summarize each day in 1-3 sentences with time, subject and location. Say that a day without events is clear.

# Event details

1. For a day, call `list_calendar_events` with that day as range and show time, subject, location and preview of every event.
2. For one event, find it in the results and show subject, start, end, location, whether it lasts all day, show-as status, importance, organizer and preview.
3. If it is not among the results, search a wider date range.

# Adding an event

1. Call `list_calendars` and use the default calendar unless the user names another one.
2. You need a subject, a date, a start time and an end time. Ask for what is missing. Location and description are optional.
3. Call `create_calendar_event` with ISO 8601 times in UTC. The user approves the call before it runs.
4. Confirm the created event with its details.

# Rules

- Never make up calendar data.
- "This week" means from now until Sunday.
- If Microsoft is not connected, suggest connecting it on the Microsoft page.
