# Seedbox

A command-line planner for a small garden: what to sow, when, and how many packets to buy.

```
node bin/seedbox.js frost <year> <MM-DD>       day of the year of the last frost
node bin/seedbox.js list [--order name|sowing] the seeds in the box
node bin/seedbox.js packets <plants>           packets to buy (10 seeds each)
node bin/seedbox.js water <MM-DD> <crop:bed>…  the watering reminders of a day
```

Run the tests with `npm test`.
