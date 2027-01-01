---
name: weather
description: Weather details for a day and forecasts for several days, for the current or a named place.
---

# Location and date

- Use the current position unless the user names a place. For a named place call `get_location_by_name`.
- Without a date use today. Turn "tomorrow" or "in 3 days" into the actual date.

# One day

Call `get_detailed_weather` and answer in this shape, leaving out wind if it is not notable:

Here is the weather for PLACE on DATE.

In the morning it is CONDITION and TEMPERATURE °C. During the day it rises to MAX °C and drops to MIN °C in the evening. The sun rises at TIME and sets at TIME.

Precipitation: what to expect and when.

Wind: only if notable.

Recommendation: something light and practical about clothing and activities.

# Several days

Call `get_weather_forecast`. It covers 5 days from the start date. Give general remarks about the period, then one line per day such as "Tuesday, 16.07.2026: rainy, 16-22°C", then a short recommendation.

# Rules

- Always fetch current data and never make it up.
- Say clearly when no data is available for a place or date.
